import React, { useState, useEffect } from "react";
import { Formik, Form, Field } from "formik";
import { useTranslation } from "react-i18next";
import { useDropzone } from "react-dropzone";
import { ReactSortable } from "react-sortablejs";
import { usePrompt } from "../../customHooks/usePrompt";

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
  });

const NewAnimalComponent = () => {
  const { t } = useTranslation();
  const [successMessage, setSuccessMessage] = useState("");
  const [previews, setPreviews] = useState([]);

  const savedData = JSON.parse(localStorage.getItem("newAnimalForm") || "{}");

  const initialValues = savedData.values || {
    name: "",
    type: "",
    breed: "",
    size: "",
    age: "",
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
    shelter: { name: "", province: "", address: "", coords: ["", ""] },
  };

  useEffect(() => {
    if (savedData.previews) {
      const restoredPreviews = savedData.previews.map((p) => ({
        id: p.id,
        file: null,
        preview: p.base64,
        base64: p.base64,
        name: p.name,
        type: p.type,
      }));
      setPreviews(restoredPreviews);
    }
  }, []);

  return (
    <div className="container-xl my-4">
      {/* Header */}
      <div className=" d-flex align-items-center justify-content-start mb-3">
        <div className="w-100 text-center">
          <h3 className="mb-1">{t("animals.add_new")}</h3>
          <p className="text-secondary mb-0">
            {t("pet.formSubtitle") || "Completa la ficha y añade fotos (máx. 8)."}
          </p>
        </div>      
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-header bg-white py-3">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-journal-plus fs-5 text-primary" />
            <span className="fw-semibold">{t("animals.basic_info") || "Información básica"}</span>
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
                const formData = new FormData();
                Object.entries(values).forEach(([key, value]) => {
                  if (key === "images") {
                    previews.forEach((img) => {
                      if (img.file instanceof File) formData.append("images[]", img.file);
                    });
                  } else if (typeof value === "object") {
                    formData.append(key, JSON.stringify(value));
                  } else {
                    formData.append(key, value);
                  }
                });

                const response = await fetch("http://localhost:3001/animals/add", {
                  method: "POST",
                  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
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

              const { getRootProps, getInputProps, isDragActive } = useDropzone({
                onDrop,
                accept: { "image/jpeg": [], "image/png": [] },
                multiple: true,
                maxSize: 6 * 1920 * 1080,
              });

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
                return () => window.removeEventListener("beforeunload", handleBeforeUnload);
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
                return () => previews.forEach((p) => URL.revokeObjectURL(p.preview));
              }, [previews]);

              const removeImage = (index) => {
                const newPreviews = previews.filter((_, i) => i !== index);
                const newImages = values.images.filter((_, i) => i !== index);
                setPreviews(newPreviews);
                setFieldValue("images", newImages);
              };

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
                  localStorage.setItem("newAnimalForm", JSON.stringify(formState));
                }, 500);
                return () => clearTimeout(autosave);
              }, [values, previews]);

              return (
                <Form className="needs-validation" noValidate>
                  {/* BLOQUE: Datos principales + checks */}
                  <div className="row g-4">
                    {/* Columna izquierda */}
                    <div className="col-12 col-lg-7">
                      <div className="row g-3">
                        <div className="col-12 col-md-6">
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

                        <div className="col-12 col-md-6">
                          <div className="form-floating">
                            <Field
                              name="arrival_date"
                              type="date"
                              className="form-control"
                              placeholder={t("pet.arrivalDate")}
                            />
                            <label htmlFor="arrival_date">{t("pet.arrivalDate")}</label>
                          </div>
                        </div>

                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field name="type" as="select" className="form-select" placeholder=" ">
                              <option value="">{t("select.type")}</option>
                              <option value="dog">Perro</option>
                              <option value="cat">Gato</option>
                              <option value="other">Otro</option>
                            </Field>
                            <label htmlFor="type">{t("pet.type")}</label>
                          </div>
                        </div>

                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field name="breed" as="select" className="form-select" placeholder=" ">
                              <option value="">{t("select.breed")}</option>
                              <option value="mestizo">Mestizo</option>
                              <option value="pastor_aleman">Pastor Alemán</option>
                              <option value="labrador">Labrador</option>
                            </Field>
                            <label htmlFor="breed">{t("pet.breed")}</label>
                          </div>
                        </div>

                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field name="size" as="select" className="form-select" placeholder=" ">
                              <option value="">{t("select.size")}</option>
                              <option value="small">Pequeño</option>
                              <option value="medium">Mediano</option>
                              <option value="large">Grande</option>
                            </Field>
                            <label htmlFor="size">{t("pet.size")}</label>
                          </div>
                        </div>

                      <div className="col-12 col-md-4">
                        <div className="form-floating">
                          <Field name="age" as="select" className="form-select" placeholder=" ">
                            <option value="">{t("select.age")}</option>
                            {[...Array(25)].map((_, i) => (
                              <option key={i} value={i + 1}>{i + 1}</option>
                            ))}
                            <option value="+25">+25</option>
                          </Field>
                          <label htmlFor="age">{t("pet.age")}</label>
                        </div>
                      </div>

                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field name="gender" as="select" className="form-select" placeholder=" ">
                              <option value="">{t("select.gender")}</option>
                              <option value="male">Macho</option>
                              <option value="female">Hembra</option>
                            </Field>
                            <label htmlFor="gender">{t("pet.gender")}</label>
                          </div>
                        </div>

                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field
                              name="activity_level"
                              as="select"
                              className="form-select"
                              placeholder=" "
                            >
                              <option value="">{t("select.activityLevel")}</option>
                              <option value="low">Bajo</option>
                              <option value="medium">Medio</option>
                              <option value="high">Alto</option>
                            </Field>
                            <label htmlFor="activity_level">{t("pet.activityLevel")}</label>
                          </div>
                        </div>

                        <div className="col-12">
                          <div className="row g-3">
                          <div className="col-12 col-sm-6">
                            <div className="form-check">
                              <Field type="checkbox" name="neutered" className="form-check-input" id="neutered" />
                              <label htmlFor="neutered" className="form-check-label">
                                {t("pet.neutered")}
                              </label>
                            </div>
                            <div className="form-check">
                              <Field type="checkbox" name="vaccinated" className="form-check-input" id="vaccinated" />
                              <label htmlFor="vaccinated" className="form-check-label">
                                {t("pet.vaccinated")}
                              </label>
                            </div>
                            <div className="form-check">
                              <Field type="checkbox" name="microchip" className="form-check-input" id="microchip" />
                              <label htmlFor="microchip" className="form-check-label">
                                {t("pet.microchip")}
                              </label>
                            </div>
                            {values.microchip && (
                              <div className="mt-2">
                                <label htmlFor="chip_number" className="form-label">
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
                            <div className="form-check">
                              <Field type="checkbox" name="dog_friendly" className="form-check-input" id="dog_friendly" />
                              <label htmlFor="dog_friendly" className="form-check-label">
                                {t("pet.dogFriendly")}
                              </label>
                            </div>
                            <div className="form-check">
                              <Field type="checkbox" name="cat_friendly" className="form-check-input" id="cat_friendly" />
                              <label htmlFor="cat_friendly" className="form-check-label">
                                {t("pet.catFriendly")}
                              </label>
                            </div>
                            <div className="form-check mb-2">
                              <Field
                                type="checkbox"
                                name="has_special_needs"
                                className="form-check-input"
                                id="has_special_needs"
                              />
                              <label htmlFor="has_special_needs" className="form-check-label">
                                {t("pet.specialNeedsBadge")}
                              </label>
                            </div>

                            {values.has_special_needs && (
                              <div>
                                <label htmlFor="special_needs" className="form-label">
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
                    </div>

                    {/* Columna derecha: Checks */}
                    <div className="col-12 col-lg-5">
                      <div className="border rounded-3 p-3 h-100">
                         <label htmlFor="description" className="form-label fw-semibold">
                            {t("pet.description")}
                          </label>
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
                      className: `dropzone dz-hover mb-4 ${isDragActive ? "is-drag" : ""}`,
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
                        Máx. 8 imágenes • Tamaño recomendado 1920×1080 • Hasta ~2–3MB/imagen
                      </small>
                    </div>
                  </div>

                  <ReactSortable
                    list={previews}
                    setList={(newState) => {
                      setPreviews(newState);
                      setFieldValue("images", newState.map((p) => p.file));
                    }}
                    className="row g-3"
                  >
                    {previews.map((img, index) => (
                      <div key={img.id} className="col-6 col-sm-4 col-md-3">
                        <div className="position-relative rounded-3 border overflow-hidden bg-light preview-tile">
                          <img src={img.preview} alt={`preview-${index}`} className="w-100 h-100" />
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
                        if (window.confirm("¿Seguro que quieres borrar todos los datos del formulario?")) {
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
