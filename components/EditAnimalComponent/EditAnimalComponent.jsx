import React, { useEffect, useMemo, useState, useRef } from "react";
import { Modal, Spinner, Button } from "react-bootstrap";
import { Formik, Form, Field } from "formik";
import { useTranslation } from "react-i18next";
import { useDropzone } from "react-dropzone";
import { ReactSortable } from "react-sortablejs";
import { usePrompt } from "../../customHooks/usePrompt";
import { useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";

const API = "http://localhost:3001";

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
  });

const authFetchJSON = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
};

const EditAnimalComponent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams(); // /animals/:id/edit
  const { userData } = useSelector((state) => state.auth || {});

  // Catálogos
  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [breedOpts, setBreedOpts] = useState([]);
  const [sizeOpts, setSizeOpts] = useState([]);
  const [ageCatOpts, setAgeCatOpts] = useState([]); // reservado si lo usas más adelante

  // Estado de carga / error
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  // Imágenes (mezcla de existentes y nuevas)
  // Estructura item: { id, file|null, preview, origin: "existing"|"new", rawValue?, name?, type? }
  const [previews, setPreviews] = useState([]);

  // Datos cargados del animal
  const [initial, setInitial] = useState(null);

  // Confirmación para cambio a "no disponible"
  const [showConfirm, setShowConfirm] = useState(false);
  const pendingSubmitRef = useRef(null);

  // Helpers
  const firstImageUrl = (img) => {
    if (!img) return "";
    if (/^https?:\/\//i.test(img)) return img;
    return `${API}/uploads/animals/${img}`;
  };

  // Cargar catálogos base (species, sizes)
  useEffect(() => {
    (async () => {
      try {
        const [spRes, szRes] = await Promise.all([
          authFetchJSON(`${API}/species?active=true`),
          authFetchJSON(`${API}/sizes?active=true`),
        ]);

        setSpeciesOpts(
          (spRes.data || spRes || []).map((s) => ({
            value: s._id,
            label: s.name_es || s.key,
          }))
        );
        setSizeOpts(
          (szRes.data || szRes || []).map((s) => ({
            value: s._id,
            label: s.name_es,
          }))
        );
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar los catálogos");
      }
    })();
  }, []);

  // Cargar datos del animal
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await authFetchJSON(`${API}/animals/${id}`);
        const a = res.data || res;

        const initialValues = {
          name: a.name || "",
          species_id: a.species_id?._id || a.species_id || "",
          breed_id: a.breed_id?._id || a.breed_id || "",
          size_id: a.size_id?._id || a.size_id || "",
          age: a.age ?? "",
          age_category_id: a.age_category_id?._id || a.age_category_id || "",
          gender: a.gender || "",
          description: a.description || "",
          neutered: !!a.neutered,
          vaccinated: !!a.vaccinated,
          microchip: !!a.microchip,
          chip_number: a.chip_number || "",
          dog_friendly: a.dog_friendly ?? false,
          cat_friendly: a.cat_friendly ?? false,
          activity_level: a.activity_level || "medium",
          has_special_needs: !!a.has_special_needs,
          special_needs: a.special_needs || "",
          arrival_date: a.arrival_date
            ? String(a.arrival_date).substring(0, 10)
            : "",
          available: a.available ?? true,
          images: [], // SOLO nuevas (File)
          shelter_id: a.shelter_id?._id || a.shelter_id || userData?._id || "",
        };

        setInitial(initialValues);

        // Previews de imágenes EXISTENTES
        const imgs = Array.isArray(a.images) ? a.images : [];
        setPreviews(
          imgs.map((img, i) => ({
            id: `existing-${i}-${img}`,
            file: null,
            preview: firstImageUrl(img),
            origin: "existing",
            rawValue: img, // para keep_images[]
          }))
        );

        // Cargar razas de la especie actual (si aplica)
        if (initialValues.species_id) {
          const bRes = await authFetchJSON(
            `${API}/breeds?species_id=${initialValues.species_id}&active=true`
          );
          const breeds = bRes?.data || bRes || [];
          setBreedOpts(breeds.map((b) => ({ value: b._id, label: b.name_es })));
        }

        setLoading(false);
      } catch (e) {
        console.error(e);
        setErr("No se pudo cargar el animal");
        setLoading(false);
      }
    })();
  }, [id, userData?._id]);

  // Cargar razas si cambia species_id
  const loadBreeds = async (species_id, setFieldValue) => {
    if (!species_id) {
      setBreedOpts([]);
      setFieldValue("breed_id", "");
      return;
    }
    try {
      const bRes = await authFetchJSON(
        `${API}/breeds?species_id=${species_id}&active=true`
      );
      const breeds = bRes?.data || bRes || [];
      setBreedOpts(breeds.map((b) => ({ value: b._id, label: b.name_es })));
    } catch (e) {
      console.error("Error loading breeds:", e);
      setBreedOpts([]);
    } finally {
      setFieldValue("breed_id", "");
    }
  };

  // Envío real al servidor
  const doSubmit = async (values, { setSubmitting }) => {
    try {
      const formData = new FormData();

      // Coaccionar available a boolean real
      const availableBool =
        values.available === true ||
        values.available === "true" ||
        values.available === 1 ||
        values.available === "1";

      const payload = {
        name: values.name,
        species_id: values.species_id || null,
        breed_id: values.breed_id || null,
        size_id: values.size_id || null,
        age: values.age === "" ? null : Number(values.age),
        age_category_id: values.age_category_id || null,
        gender: values.gender || "unknown",
        description: values.description || "",
        neutered: !!values.neutered,
        vaccinated: !!values.vaccinated,
        microchip: !!values.microchip,
        chip_number: values.microchip ? values.chip_number || "" : "",
        dog_friendly: values.dog_friendly === "" ? null : !!values.dog_friendly,
        cat_friendly: values.cat_friendly === "" ? null : !!values.cat_friendly,
        activity_level: values.activity_level || "medium",
        has_special_needs: !!values.has_special_needs,
        special_needs: values.has_special_needs ? values.special_needs || "" : "",
        arrival_date: values.arrival_date || "",
        available: availableBool,
        shelter_id: values.shelter_id || userData?._id || "",
      };

      Object.entries(payload).forEach(([k, v]) => {
        if (v === null || v === undefined) formData.append(k, "");
        else formData.append(k, v);
      });

      // Imágenes EXISTENTES que se mantienen (en el orden actual)
      const keepImages = previews
        .filter((p) => p.origin === "existing")
        .map((p) => p.rawValue);
      keepImages.forEach((img) => formData.append("keep_images[]", img));

      // Imágenes NUEVAS
      const newFiles = previews
        .filter((p) => p.origin === "new" && p.file instanceof File)
        .map((p) => p.file);
      newFiles.forEach((file) => formData.append("images[]", file));

      const res = await fetch(`${API}/animals/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: formData,
      });

      if (!res.ok) throw new Error(await res.text());

      setSuccessMessage(t("animals.updated_ok") || "Animal actualizado correctamente");
      setShowSuccess(true);
      setTimeout(() => navigate(`/pet/${id}`), 3000);
    } catch (e) {
      console.error(e);
      alert(t("animals.error_update") || "No se pudo actualizar el animal");
    } finally {
      setSubmitting(false);
    }
  };

  // Interceptor de submit: abre confirm si pasa de disponible -> no disponible
  const handleSubmit = (values, helpers) => {
    const oldAvailable = initial?.available ?? true;
    const newAvailable =
      values.available === true ||
      values.available === "true" ||
      values.available === 1 ||
      values.available === "1";

    if (oldAvailable && !newAvailable) {
      // Guardar envío pendiente y abrir modal
      pendingSubmitRef.current = { values: { ...values, available: newAvailable }, helpers };
      setShowConfirm(true);
    } else {
      // Envío normal
      doSubmit({ ...values, available: newAvailable }, helpers);
    }
  };

  // Borrar una imagen del array visual (si era existing, simplemente no se envía en keep_images[])
  const removeImageAt = (index, values, setFieldValue) => {
    const next = previews.filter((_, i) => i !== index);
    setPreviews(next);
    // Reconstituir values.images solo con las nuevas en el orden actual
    setFieldValue(
      "images",
      next.filter((p) => p.origin === "new").map((p) => p.file)
    );
  };

  const initialValues = useMemo(
    () =>
      initial || {
        name: "",
        species_id: "",
        breed_id: "",
        size_id: "",
        age: "",
        age_category_id: "",
        gender: "",
        description: "",
        neutered: false,
        vaccinated: false,
        microchip: false,
        chip_number: "",
        dog_friendly: false,
        cat_friendly: false,
        activity_level: "medium",
        has_special_needs: false,
        special_needs: "",
        arrival_date: "",
        available: true,
        images: [],
        shelter_id: userData?._id || "",
      },
    [initial, userData?._id]
  );

  if (loading) {
    return (
      <div className="container-xl my-4">
        <div className="alert alert-info">Cargando ficha...</div>
      </div>
    );
  }

  if (err) {
    return (
      <div className="container-xl my-4">
        <div className="alert alert-danger">{err}</div>
      </div>
    );
  }

  return (
    <div className="container-xl my-4">
      {/* Header */}
      <div className="d-flex align-items-center justify-content-start mb-3">
        <div className="w-100 text-center">
          <h3 className="mb-1">{t("animals.edit") || "Editar animal"}</h3>
          <p className="text-secondary mb-0">
            {t("animals.edit_subtitle") || "Actualiza los datos y las fotos (máx. 8)."}
          </p>
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-header bg-white py-3">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-journal-text fs-5 text-primary" />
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

          <Formik initialValues={initialValues} enableReinitialize onSubmit={handleSubmit}>
            {({ values, setFieldValue, dirty, isSubmitting }) => {
              usePrompt(
                t("common.unsaved_changes") ||
                  "Tienes cambios sin guardar. ¿Seguro que quieres salir?",
                dirty || previews.length > 0
              );

              // Si cambia species_id en edición, recarga razas
              useEffect(() => {
                if (values.species_id) {
                  loadBreeds(values.species_id, setFieldValue);
                } else {
                  setBreedOpts([]);
                  setFieldValue("breed_id", "");
                }
                // eslint-disable-next-line react-hooks/exhaustive-deps
              }, [values.species_id]);

              // === Dropzone dentro del render de Formik ===
              const handleDrop = async (acceptedFiles) => {
                const maxTotal = 8;
                if (previews.length + acceptedFiles.length > maxTotal) {
                  alert(`Máximo ${maxTotal} imágenes permitidas`);
                  return;
                }
                const validFiles = acceptedFiles.filter(
                  (file) =>
                    file.size <= 6 * 1920 * 1080 &&
                    ["image/jpeg", "image/png"].includes(file.type)
                );

                const newPreviews = await Promise.all(
                  validFiles.map(async (file, index) => ({
                    id: `new-${Date.now()}-${index}`,
                    file,
                    preview: URL.createObjectURL(file),
                    origin: "new",
                    base64: await fileToBase64(file),
                    name: file.name,
                    type: file.type,
                  }))
                );

                setPreviews((prev) => [...prev, ...newPreviews]);
                setFieldValue("images", [...values.images, ...validFiles]);
              };

              const { getRootProps, getInputProps, isDragActive } = useDropzone({
                onDrop: handleDrop,
                accept: { "image/jpeg": [], "image/png": [] },
                multiple: true,
                maxSize: 6 * 1920 * 1080,
              });

              return (
                <Form className="needs-validation" noValidate>
                  {/* Disponibilidad (movido arriba para visibilidad) */}
                  <div className="row g-4">
                    <div className="col-12 col-md-4">
                      <div className="form-floating">
                        <Field name="available" as="select" className="form-select">
                          <option value={true}>{t("animals.available") || "Disponible"}</option>
                          <option value={false}>{t("animals.unavailable") || "No disponible"}</option>
                        </Field>
                        <label htmlFor="available">
                          {t("filters.byavailable") || "Disponibilidad"}
                        </label>
                      </div>
                    </div>

                    <div className="col-12 col-lg-12">
                      <div className="row g-3">
                        {/* Nombre */}
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field name="name" className="form-control" placeholder={t("pet.name")} />
                            <label htmlFor="name">{t("pet.name")}</label>
                          </div>
                        </div>

                        {/* Especie */}
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field name="species_id" as="select" className="form-select">
                              <option value="">{t("select.type")}</option>
                              {speciesOpts.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </Field>
                            <label htmlFor="species_id">{t("pet.type")}</label>
                          </div>
                        </div>

                        {/* Raza */}
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field
                              name="breed_id"
                              as="select"
                              className="form-select"
                              disabled={breedOpts.length === 0}
                            >
                              <option value="">
                                {breedOpts.length === 0
                                  ? t("select.noBreedsAvailable") || "No disponible"
                                  : t("select.breed")}
                              </option>
                              {breedOpts.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </Field>
                            <label htmlFor="breed_id">{t("pet.breed")}</label>
                          </div>
                        </div>

                        {/* Tamaño */}
                        <div className="col-12 col-md-4">
                          <div className="form-floating">
                            <Field name="size_id" as="select" className="form-select">
                              <option value="">{t("select.size")}</option>
                              {sizeOpts.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </Field>
                            <label htmlFor="size_id">{t("pet.size")}</label>
                          </div>
                        </div>

                        {/* Edad */}
                        <div className="col-12 col-md-2">
                          <div className="form-floating">
                            <Field name="age" type="number" step="0.1" min="0" className="form-control" />
                            <label htmlFor="age">{t("pet.age")} (años)</label>
                          </div>
                        </div>

                        {/* Género */}
                        <div className="col-12 col-md-2">
                          <div className="form-floating">
                            <Field name="gender" as="select" className="form-select">
                              <option value="">{t("select.gender")}</option>
                              <option value="male">{t("pet.male")}</option>
                              <option value="female">{t("pet.female")}</option>
                              <option value="unknown">{t("pet.unknown")}</option>
                            </Field>
                            <label htmlFor="gender">{t("pet.gender")}</label>
                          </div>
                        </div>

                        {/* Nivel de actividad */}
                        <div className="col-12 col-md-2">
                          <div className="form-floating">
                            <Field name="activity_level" as="select" className="form-select">
                              <option value="low">{t("pet.activity.low") || "Bajo"}</option>
                              <option value="medium">{t("pet.activity.medium") || "Medio"}</option>
                              <option value="high">{t("pet.activity.high") || "Alto"}</option>
                            </Field>
                            <label htmlFor="activity_level">
                              {t("pet.activityLevel") || "Nivel de actividad"}
                            </label>
                          </div>
                        </div>

                        {/* Fecha llegada */}
                        <div className="col-12 col-md-2">
                          <div className="form-floating">
                            <Field name="arrival_date" type="date" className="form-control" />
                            <label htmlFor="arrival_date">{t("pet.arrivalDate")}</label>
                          </div>
                        </div>
                      </div>

                      {/* Checks */}
                      <div className="col-12 mt-3">
                        <div className="row g-3">
                          <div className="col-12 col-sm-6">
                            <div className="form-check text-start">
                              <Field type="checkbox" name="neutered" className="form-check-input" id="neutered" />
                              <label htmlFor="neutered" className="form-check-label">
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
                              <label htmlFor="vaccinated" className="form-check-label">
                                {t("pet.vaccinated")}
                              </label>
                            </div>

                            <div className="form-check text-start">
                              <Field type="checkbox" name="microchip" className="form-check-input" id="microchip" />
                              <label htmlFor="microchip" className="form-check-label">
                                {t("pet.microchip")}
                              </label>
                            </div>

                            {values.microchip && (
                              <div className="mt-2 mb-2">
                                <label htmlFor="chip_number" className="form-label">
                                  {t("pet.chipNumber")}
                                </label>
                                <Field name="chip_number" className="form-control" placeholder={t("pet.chipNumber")} />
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
                              <label htmlFor="dog_friendly" className="form-check-label">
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
                              <label htmlFor="cat_friendly" className="form-check-label">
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
                              <label htmlFor="has_special_needs" className="form-check-label">
                                {t("pet.specialNeedsBadge")}
                              </label>
                            </div>

                            {values.has_special_needs && (
                              <div className="mt-2 mb-2">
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

                      <hr className="my-4" />
                      <h6>{t("pet.description") || "Descripción"}</h6>
                      <div className="p-3 h-100">
                        <Field as="textarea" name="description" className="form-control" rows="8" maxLength={500} />
                        <div className="form-text">
                          {t("pet.description_help") ||
                            "Cuenta su carácter, rutinas, miedos o necesidades."}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Imágenes */}
                  <hr className="my-4" />
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <i className="bi bi-images text-primary" />
                    <h6 className="mb-0">{t("pet.images") || "Imágenes"}</h6>
                    <span className="text-secondary small">({previews.length}/8)</span>
                  </div>

                  <div
                    {...getRootProps({
                      className: `dropzone dz-hover mb-3 ${isDragActive ? "is-drag" : ""}`,
                    })}
                  >
                    {/* input gestionado por react-dropzone: el clic en toda el área abre el diálogo */}
                    <input {...getInputProps()} />
                    <div className="text-center p-3 border rounded-3 bg-light">
                      <i className="bi bi-cloud-arrow-up-fill fs-1 text-primary mb-2" />
                      <p className="mb-1 fw-semibold">
                        {t("pet.addImage") || "Arrastra o haz clic para subir imágenes JPG/PNG"}
                      </p>
                      <small className="text-secondary d-block mb-2">
                        Máx. 8 imágenes • Tamaño recomendado 1920×1080 • Hasta ~2–3MB/imagen
                      </small>
                    </div>
                  </div>

                  <ReactSortable
                    list={previews}
                    setList={(newState) => {
                      setPreviews(newState);
                      // Reconstituye values.images con los Files (solo de los "new") en el nuevo orden
                      const newFiles = newState.filter((p) => p.origin === "new").map((p) => p.file);
                      setFieldValue("images", newFiles);
                    }}
                    className="row g-3"
                  >
                    {previews.map((img, index) => (
                      <div key={img.id} className="col-6 col-sm-4 col-md-3">
                        <div className="position-relative rounded-3 border overflow-hidden bg-light preview-tile">
                          <img src={img.preview} alt={`preview-${index}`} className="w-100 h-100" />
                          {img.origin === "existing" && (
                            <span className="badge bg-secondary position-absolute start-0 top-0 m-2">
                              {t("common.existing") || "Existente"}
                            </span>
                          )}
                          <button
                            type="button"
                            className="btn btn-light btn-sm position-absolute top-0 end-0 m-2 rounded-pill shadow-sm"
                            title={t("common.remove") || "Eliminar"}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImageAt(index, values, setFieldValue);
                            }}
                          >
                            <i className="fa fa-trash" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </ReactSortable>

                  {/* Acciones */}
                  <div className="mt-4 d-flex flex-wrap gap-2">
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      <i className="bi bi-check2-circle me-1" />
                      {t("animals.save_changes") || "Guardar cambios"}
                    </button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(-1)}>
                      <i className="bi bi-arrow-left me-1" />
                      {t("common.cancel") || "Volver"}
                    </button>
                  </div>
                </Form>
              );
            }}
          </Formik>
        </div>
      </div>

      {/* Modal de confirmación de cambio a No disponible */}
      <Modal
        show={showConfirm}
        onHide={() => {
          setShowConfirm(false);
          // liberar bloqueo de envío si cancelan
          pendingSubmitRef.current?.helpers?.setSubmitting(false);
          pendingSubmitRef.current = null;
        }}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>{t("common.confirm_unavailable") || "Confirmar cambio"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {t("animals.confirm_unavailable") ||
            "¿Seguro que quieres marcar este animal como No disponible? Esta acción puede ocultarlo del listado público."}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => {
              setShowConfirm(false);
              pendingSubmitRef.current?.helpers?.setSubmitting(false);
              pendingSubmitRef.current = null;
            }}
          >
            {t("common.cancel") || "Cancelar"}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const pending = pendingSubmitRef.current;
              setShowConfirm(false);
              if (pending) {
                doSubmit(pending.values, pending.helpers);
                pendingSubmitRef.current = null;
              }
            }}
          >
            {t("common.confirm") || "Sí, continuar"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal de éxito */}
      <Modal show={showSuccess} onHide={() => navigate(`/pet/${id}`)} centered>
        <Modal.Body className="text-center">
          <div className="d-flex flex-column align-items-center">
            <Spinner animation="border" variant="primary" role="status" className="mb-3">
              <span className="visually-hidden">{t("common.loading") || "Cargando..."}</span>
            </Spinner>

            <div>
              {successMessage || t("animals.success_update") || "El animal se ha actualizado correctamente."}
            </div>

            <p className="mt-2 text-muted">
              {t("animals.redirecting") || "Redirigiendo ..."}
            </p>
          </div>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default EditAnimalComponent;
