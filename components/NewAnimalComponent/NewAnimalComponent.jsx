import React, { useState, useEffect } from "react";
import { Formik, Form, Field } from "formik";
import { useTranslation } from "react-i18next";
import { useDropzone } from "react-dropzone";
import { ReactSortable } from "react-sortablejs";
import { usePrompt } from "../../customHooks/usePrompt";
import { useSelector } from "react-redux";

const API = "http://localhost:3001"; // 👈 ajusta base si es distinto

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
  });

const fetchJSON = async (url, token) => {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token") || token}`,
    },
  });
  if (!res.ok) throw new Error(`Error fetch: ${url}`);
  return res.json();
};

const NewAnimalComponent = () => {
  const { t } = useTranslation();
  const [successMessage, setSuccessMessage] = useState("");
  const [previews, setPreviews] = useState([]);

  // Catálogos
  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [breedOpts, setBreedOpts] = useState([]);
  const [sizeOpts, setSizeOpts] = useState([]);
  const [ageCatOpts, setAgeCatOpts] = useState([]);
  const { userData } = useSelector((state) => state.auth);
  // Control para edad
  const [useAgeCategory, setUseAgeCategory] = useState(true);

  const savedData = JSON.parse(localStorage.getItem("newAnimalForm") || "{}");

  const initialValues = savedData.values || {
    name: "",
    species: "", // 👈 cambia "type" → "species"
    breed: "",
    size: "",
    age: "", // años decimales (number en el modelo)
    age_category: "", // solo para UI
    gender: "",
    description: "",
    neutered: false,
    vaccinated: false,
    microchip: false,
    chip_number: "",
    dog_friendly: false,
    cat_friendly: false,
    activity_level: "",
    has_special_needs: false,
    special_needs: "",
    arrival_date: "",
    images: [],
    shelter_id: userData?._id || "", // 👈 requerido por el modelo
  };

  // Restaurar previews guardados
  useEffect(() => {
    if (savedData.previews) {
      const restored = savedData.previews.map((p) => ({
        id: p.id,
        file: null,
        preview: p.base64,
        base64: p.base64,
        name: p.name,
        type: p.type,
      }));
      setPreviews(restored);
    }
  }, []);

  // Cargar catálogos base: species + shelters
  useEffect(() => {
    (async () => {
      try {
        const [spRes, shRes] = await Promise.all([fetchJSON(`${API}/species`)]);
        console.log("Species response:", spRes);
        setSpeciesOpts(
          spRes?.map
            ? spRes.map((s) => ({ value: s.key, label: s.name_es || s.key }))
            : (spRes.data || []).map((s) => ({
                value: s.key,
                label: s.name_es || s.key,
              }))
        );
      } catch (e) {
        console.error("Error loading species:", e);
      }
    })();
  }, []);

  // Cargar dependientes por species: breeds, sizes, age-categories
  const loadDependentCatalogs = async (species) => {
    if (!species) {
      setBreedOpts([]);
      setSizeOpts([]);
      setAgeCatOpts([]);
      return;
    }
    try {
      const [bRes, sRes, aRes] = await Promise.all([
        fetchJSON(
          `${API}/breeds?species=${encodeURIComponent(species)}&active=true`
        ),
        fetchJSON(`${API}/sizes`),
      ]);

      const breeds = bRes?.data || bRes || [];
      setBreedOpts(
        breeds.map((b) => ({ value: b.slug, label: b.name_es || b.slug }))
      );

      // sizes: incluir globales (species:null) — el backend ya los devolverá si así lo configuras,
      // si no, puedes pedir explícitamente sizes?species=null
      const sizes = sRes?.data || sRes || [];
      setSizeOpts(
        sizes.map((s) => ({ value: s.slug, label: s.name_es || s.slug }))
      );

      const ages = aRes?.data || aRes || [];
      // Ordena por min_years asc, luego max_years
      ages.sort((a, b) => {
        const A = a.min_years ?? -Infinity;
        const B = b.min_years ?? -Infinity;
        if (A !== B) return A - B;
        const Am = a.max_years ?? Infinity;
        const Bm = b.max_years ?? Infinity;
        return Am - Bm;
      });
      setAgeCatOpts(
        ages.map((a) => ({
          value: a.slug,
          label:
            a.name_es ||
            `${a.slug} (${a.min_years ?? "?"}–${a.max_years ?? "∞"} años)`,
          min: a.min_years,
          max: a.max_years,
        }))
      );
    } catch (e) {
      console.error("Error loading dependent catalogs:", e);
    }
  };

  return (
    <div className="container-xl my-4">
      {/* Header */}
      <div className=" d-flex align-items-center justify-content-start mb-3">
        <div className="w-100 text-center">
          <h3 className="mb-1">{t("animals.add_new")}</h3>
          <p className="text-secondary mb-0">
            {t("pet.formSubtitle") ||
              "Completa la ficha y añade fotos (máx. 8)."}
          </p>
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-header bg-white py-3">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-journal-plus fs-5 text-primary" />
            <span className="fw-semibold">
              {t("animals.basic_info") || "Información básica"}
            </span>
          </div>
        </div>

        <div className="card-body">
          {successMessage && (
            <div className="alert alert-success" role="alert">
              {successMessage}
            </div>
          )}

          <Formik
            initialValues={initialValues}
            enableReinitialize
            onSubmit={async (values, { resetForm }) => {
              try {
                // Validación mínima clave
                if (!values.species) {
                  alert("Selecciona una especie.");
                  return;
                }
                if (values.age === "" || Number.isNaN(Number(values.age))) {
                  alert("Indica la edad (en años).");
                  return;
                }

                const formData = new FormData();

                // Adaptar a modelo backend
                const payload = {
                  name: values.name,
                  species: values.species,
                  breed: values.breed || "",
                  size: values.size || "",
                  age: Number(values.age),
                  gender: values.gender || "unknown",
                  description: values.description || "",
                  neutered: !!values.neutered,
                  vaccinated: !!values.vaccinated,
                  microchip: !!values.microchip,
                  chip_number: values.microchip ? values.chip_number || "" : "",
                  dog_friendly:
                    values.dog_friendly === "" ? null : !!values.dog_friendly,
                  cat_friendly:
                    values.cat_friendly === "" ? null : !!values.cat_friendly,
                  activity_level: values.activity_level || "medium",
                  has_special_needs: !!values.has_special_needs,
                  special_needs: values.has_special_needs
                    ? values.special_needs || ""
                    : "",
                  arrival_date: values.arrival_date || "",
                  shelter_id: userData._id, // 👈 SIEMPRE el refugio logueado
                };

                Object.entries(payload).forEach(([k, v]) => {
                  formData.append(k, v);
                });

                // Imágenes
                previews.forEach((img) => {
                  if (img.file instanceof File)
                    formData.append("images[]", img.file);
                });

                const response = await fetch(`${API}/animals/add`, {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                  },
                  body: formData,
                });

                if (!response.ok) throw new Error("Error al guardar el animal");

                setSuccessMessage(t("animals.success_message"));
                resetForm();
                setPreviews([]);
                localStorage.removeItem("newAnimalForm");
              } catch (error) {
                console.error(error);
                alert(t("animals.error_message"));
              }
            }}
          >
            {({ values, setFieldValue, dirty, resetForm }) => {
              usePrompt(
                "Tienes cambios sin guardar. ¿Seguro que quieres salir?",
                dirty || previews.length > 0
              );

              // Cuando cambia species, recargar catálogos dependientes
              useEffect(() => {
                loadDependentCatalogs(values.species);
                // Al cambiar especie, limpiamos dependientes
                setFieldValue("breed", "");
                setFieldValue("size", "");
                setFieldValue("age_category", "");
                // Si usamos categoría, resetea edad hasta que elija una
                if (useAgeCategory) setFieldValue("age", "");
              }, [values.species]);

              // Al seleccionar categoría de edad, propagamos una edad sugerida
              useEffect(() => {
                if (!useAgeCategory) return;
                const selected = ageCatOpts.find(
                  (a) => a.value === values.age_category
                );
                if (!selected) return;
                // Sugerir la media del rango (o min si max es null)
                const min = selected.min ?? 0;
                const max = selected.max ?? min;
                const suggested = selected.max == null ? min : (min + max) / 2;
                setFieldValue("age", Number(suggested.toFixed(1)));
              }, [values.age_category, useAgeCategory, ageCatOpts]);

              const onDrop = async (acceptedFiles) => {
                if (previews.length + acceptedFiles.length > 8) {
                  alert("Máximo 8 imágenes permitidas");
                  return;
                }
                const validFiles = acceptedFiles.filter(
                  (file) =>
                    file.size <= 6 * 1920 * 1080 &&
                    ["image/jpeg", "image/png"].includes(file.type)
                );

                const newPreviews = await Promise.all(
                  validFiles.map(async (file, index) => ({
                    id: `${Date.now()}-${index}`,
                    file,
                    preview: URL.createObjectURL(file),
                    base64: await fileToBase64(file),
                    name: file.name,
                    type: file.type,
                  }))
                );

                setPreviews((prev) => [...prev, ...newPreviews]);
                setFieldValue("images", [...values.images, ...validFiles]);
              };

              const { getRootProps, getInputProps, isDragActive } = useDropzone(
                {
                  onDrop,
                  accept: { "image/jpeg": [], "image/png": [] },
                  multiple: true,
                  maxSize: 6 * 1920 * 1080,
                }
              );

              useEffect(() => {
                const formDirty = dirty || previews.length > 0;
                const handleBeforeUnload = (e) => {
                  if (formDirty) {
                    e.preventDefault();
                    e.returnValue =
                      "Tienes cambios sin guardar. ¿Seguro que quieres salir?";
                  }
                };
                window.addEventListener("beforeunload", handleBeforeUnload);
                return () =>
                  window.removeEventListener(
                    "beforeunload",
                    handleBeforeUnload
                  );
              }, [dirty, previews]);

              useEffect(() => {
                const handleUnload = () => {
                  const formDirty = dirty || previews.length > 0;
                  if (formDirty) localStorage.removeItem("newAnimalForm");
                };
                window.addEventListener("unload", handleUnload);
                return () => window.removeEventListener("unload", handleUnload);
              }, [dirty, previews]);

              useEffect(() => {
                return () =>
                  previews.forEach((p) => URL.revokeObjectURL(p.preview));
              }, [previews]);

              const removeImage = (index) => {
                const newPreviews = previews.filter((_, i) => i !== index);
                const newImages = values.images.filter((_, i) => i !== index);
                setPreviews(newPreviews);
                setFieldValue("images", newImages);
              };

              // Autosave
              useEffect(() => {
                const autosave = setTimeout(() => {
                  const formState = {
                    values,
                    previews: previews.map((p) => ({
                      id: p.id,
                      base64: p.base64,
                      name: p.name,
                      type: p.type,
                    })),
                  };
                  localStorage.setItem(
                    "newAnimalForm",
                    JSON.stringify(formState)
                  );
                }, 500);
                return () => clearTimeout(autosave);
              }, [values, previews]);

              return (
                <Form className="needs-validation" noValidate>
                  {/* BLOQUE: Datos principales + checks */}
                  <div className="row g-4">
                    {/* Columna izquierda */}
                    <div className="col-12 col-lg-12">
                      <div className="row g-3">
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field
                              name="name"
                              className="form-control"
                              placeholder={t("pet.name")}
                            />
                            <label htmlFor="name" className="form-label">
                              {t("pet.name")}
                            </label>
                          </div>
                        </div>

                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field
                              name="arrival_date"
                              type="date"
                              className="form-control"
                              placeholder={t("pet.arrivalDate")}
                            />
                            <label htmlFor="arrival_date">
                              {t("pet.arrivalDate")}
                            </label>
                          </div>
                        </div>

                        {/* species */}
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field
                              name="species"
                              as="select"
                              className="form-select"
                              placeholder=" "
                            >
                              <option value="">{t("select.type")}</option>
                              {speciesOpts.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </Field>
                            <label htmlFor="species">{t("pet.type")}</label>
                          </div>
                        </div>

                        {/* breed */}
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field
                              name="breed"
                              as="select"
                              className="form-select"
                              placeholder=" "
                            >
                              <option value="">{t("select.breed")}</option>
                              {breedOpts.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </Field>
                            <label htmlFor="breed">{t("pet.breed")}</label>
                          </div>
                        </div>

                        {/* size */}
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field
                              name="size"
                              as="select"
                              className="form-select"
                              placeholder=" "
                            >
                              <option value="">{t("select.size")}</option>
                              {sizeOpts.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </Field>
                            <label htmlFor="size">{t("pet.size")}</label>
                          </div>
                        </div>

                        {/* age / age category */}
                        <div className="col-12 col-md-2">
                          
                            <div className="form-floating">
                              <Field
                                name="age"
                                type="number"
                                step="0.1"
                                min="0"
                                className="form-control"
                                placeholder="Edad (años)"
                              />
                              <label htmlFor="age">{t("pet.age")} (años)</label>
                            </div>
                        </div>

                        {/* gender */}
                        <div className="col-12 col-md-2">
                          <div className="form-floating">
                            <Field
                              name="gender"
                              as="select"
                              className="form-select"
                              placeholder=" "
                            >
                              <option value="">{t("select.gender")}</option>
                              <option value="male">{t("pet.male")}</option>
                              <option value="female">{t("pet.female")}</option>
                              <option value="unknown">
                                {t("pet.unknown")}
                              </option>
                            </Field>
                            <label htmlFor="gender">{t("pet.gender")}</label>
                          </div>
                        </div>

                        {/* checks */}
                        <div className="col-12">
                          <div className="row g-3">
                            <div className="col-12 col-sm-6">
                              <div className="form-check text-start">
                                <Field
                                  type="checkbox"
                                  name="neutered"
                                  className="form-check-input"
                                  id="neutered"
                                />
                                <label
                                  htmlFor="neutered"
                                  className="form-check-label"
                                >
                                  {t("pet.neutered")}
                                </label>
                              </div>
                              <div className="form-check text-start">
                                <Field
                                  type="checkbox"
                                  name="vaccinated"
                                  className="form-check-input"
                                  id="vaccinated"
                                />
                                <label
                                  htmlFor="vaccinated"
                                  className="form-check-label"
                                >
                                  {t("pet.vaccinated")}
                                </label>
                              </div>
                              <div className="form-check text-start">
                                <Field
                                  type="checkbox"
                                  name="microchip"
                                  className="form-check-input"
                                  id="microchip"
                                />
                                <label
                                  htmlFor="microchip"
                                  className="form-check-label"
                                >
                                  {t("pet.microchip")}
                                </label>
                              </div>
                              {values.microchip && (
                                <div className="mt-2 mb-2">
                                  <label
                                    htmlFor="chip_number"
                                    className="form-label"
                                  >
                                    {t("pet.chipNumber")}
                                  </label>
                                  <Field
                                    name="chip_number"
                                    className="form-control"
                                    placeholder={t("pet.chipNumber")}
                                  />
                                </div>
                              )}
                            </div>

                            <div className="col-12 col-sm-6">
                              <div className="form-check text-start">
                                <Field
                                  type="checkbox"
                                  name="dog_friendly"
                                  className="form-check-input"
                                  id="dog_friendly"
                                />
                                <label
                                  htmlFor="dog_friendly"
                                  className="form-check-label"
                                >
                                  {t("pet.dogFriendly")}
                                </label>
                              </div>
                              <div className="form-check text-start">
                                <Field
                                  type="checkbox"
                                  name="cat_friendly"
                                  className="form-check-input"
                                  id="cat_friendly"
                                />
                                <label
                                  htmlFor="cat_friendly"
                                  className="form-check-label"
                                >
                                  {t("pet.catFriendly")}
                                </label>
                              </div>
                              <div className="form-check mb-2 text-start">
                                <Field
                                  type="checkbox"
                                  name="has_special_needs"
                                  className="form-check-input"
                                  id="has_special_needs"
                                />
                                <label
                                  htmlFor="has_special_needs"
                                  className="form-check-label"
                                >
                                  {t("pet.specialNeedsBadge")}
                                </label>
                              </div>

                              {values.has_special_needs && (
                                <div className="mt-2 mb-2">
                                  <label
                                    htmlFor="special_needs"
                                    className="form-label"
                                  >
                                    {t("pet.specialNeeds")}
                                  </label>
                                  <Field
                                    as="textarea"
                                    name="special_needs"
                                    className="form-control"
                                    rows="5"
                                    placeholder={t("pet.specialNeeds")}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      <hr className="my-4" />
                      <h6 className="text-start mb-0">{t("pet.description") || "Descripción"}</h6>
                       <div className=" p-3 h-100">
                          
                        
                        <Field
                          as="textarea"
                          name="description"
                          className="form-control"
                          rows="8"
                          maxLength={500}
                          placeholder={t("pet.description")}
                        />
                        <div className="form-text">
                          {t("pet.description_help") ||
                            "Cuenta su carácter, rutinas, miedos o necesidades."}
                        </div>
                      </div>
                    </div>

                   
                  </div>

                  {/* BLOQUE: Imágenes */}
                  <hr className="my-4" />
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <i className="bi bi-images text-primary" />
                    <h6 className="mb-0">{t("pet.images") || "Imágenes"}</h6>
                    <span className="text-secondary small">
                      ({previews.length}/8)
                    </span>
                  </div>

                  <div
                    {...getRootProps({
                      className: `dropzone dz-hover mb-4 ${
                        isDragActive ? "is-drag" : ""
                      }`,
                    })}
                  >
                    <input {...getInputProps()} />
                    <div className="text-center">
                      <i className="bi bi-cloud-arrow-up-fill fs-1 text-primary mb-2" />
                      <p className="mb-1 fw-semibold">
                        {t("pet.addImage") ||
                          "Arrastra o haz clic para subir imágenes JPG/PNG"}
                      </p>
                      <small className="text-secondary">
                        Máx. 8 imágenes • Tamaño recomendado 1920×1080 • Hasta
                        ~2–3MB/imagen
                      </small>
                    </div>
                  </div>

                  <ReactSortable
                    list={previews}
                    setList={(newState) => {
                      setPreviews(newState);
                      setFieldValue(
                        "images",
                        newState.map((p) => p.file)
                      );
                    }}
                    className="row g-3"
                  >
                    {previews.map((img, index) => (
                      <div key={img.id} className="col-6 col-sm-4 col-md-3">
                        <div className="position-relative rounded-3 border overflow-hidden bg-light preview-tile">
                          <img
                            src={img.preview}
                            alt={`preview-${index}`}
                            className="w-100 h-100"
                          />
                          <button
                            type="button"
                            className="btn btn-light btn-sm position-absolute top-0 end-0 m-2 rounded-pill shadow-sm"
                            aria-label="Eliminar"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImage(index);
                            }}
                          >
                            <i className="bi bi-trash3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </ReactSortable>

                  {/* Acciones */}
                  <div className="mt-4 d-flex flex-wrap gap-2">
                    <button type="submit" className="btn btn-primary">
                      <i className="bi bi-check2-circle me-1" />
                      {t("animals.save")}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      onClick={() => {
                        if (
                          window.confirm(
                            "¿Seguro que quieres borrar todos los datos del formulario?"
                          )
                        ) {
                          setPreviews([]);
                          localStorage.removeItem("newAnimalForm");
                          resetForm();
                        }
                      }}
                    >
                      <i className="bi bi-trash me-1" />
                      {t("animals.clear_form") || "Limpiar formulario"}
                    </button>
                  </div>
                </Form>
              );
            }}
          </Formik>
        </div>
      </div>
    </div>
  );
};

export default NewAnimalComponent;
