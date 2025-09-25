import React, { useState, useEffect, useCallback, useRef } from "react";
import { Formik, Form, Field, useFormikContext } from "formik";
import { useTranslation } from "react-i18next";
import { useDropzone } from "react-dropzone";
import { ReactSortable } from "react-sortablejs";
import { useSelector } from "react-redux";
import { Modal, Button, Spinner } from "react-bootstrap";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import { useToast } from "../../customHooks/useToast";

const API = import.meta.env.VITE_API_URL;

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
  });

// ---- Efectos ligados a Formik (hooks correctos)
function CatalogEffects({ loadDependentCatalogs, useAgeCategory, ageCatOpts }) {
  const { values, setFieldValue } = useFormikContext();

  useEffect(() => {
    loadDependentCatalogs(values.species_id);
    setFieldValue("breed_id", "");
    setFieldValue("age_category_id", "");
    if (useAgeCategory) setFieldValue("age", "");
  }, [values.species_id]);

  useEffect(() => {
    if (!useAgeCategory) return;
    const selected = ageCatOpts.find((a) => a.value === values.age_category_id);
    if (!selected) return;
    const min = selected.min ?? 0;
    const max = selected.max ?? min;
    const suggested = selected.max == null ? min : (min + max) / 2;
    setFieldValue("age", Number(suggested.toFixed(1)));
  }, [values.age_category_id, useAgeCategory, ageCatOpts]);

  return null;
}

const NewAnimalComponent = () => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const { t } = useTranslation();

  const [successMessage, setSuccessMessage] = useState("");
  const [previews, setPreviews] = useState([]); // [{id,file,preview,base64,name,type,origin?}]

  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [breedOpts, setBreedOpts] = useState([]);
  const [sizeOpts, setSizeOpts] = useState([]);
  const [ageCatOpts, setAgeCatOpts] = useState([]);
  const { userData } = useSelector((state) => state.auth);
  const [useAgeCategory, setUseAgeCategory] = useState(true);

  // cámara
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cameraInputRef = useRef(null);
  const [showCam, setShowCam] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [toast, setToast] = useState({ show: false, message: "", variant: "danger" });
  const showToastError = (message, variant = "danger") => {
    setToast({ show: true, message, variant });
    setTimeout(() => setToast({ show: false, message: "", variant }), 3000);
  };

  const savedData = JSON.parse(localStorage.getItem("newAnimalForm") || "{}");

  const initialValues = savedData.values || {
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
    activity_level: "",
    has_special_needs: false,
    special_needs: "",
    arrival_date: "",
    images: [],
    shelter_id: userData?._id || "",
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
        origin: "restored",
      }));
      setPreviews(restored);
    }
  }, []);

  // Cargar species/sizes base
  useEffect(() => {
    (async () => {
      try {
        const [spRes, szRes] = await Promise.all([
          fetchJSON(`${API}/species`),
          fetchJSON(`${API}/sizes?active=true`),
        ]);
        setSpeciesOpts((spRes.data || spRes || []).map((s) => ({
          value: s._id,
          label: s.name_es || s.key,
        })));
        setSizeOpts((szRes.data || szRes || []).map((s) => ({
          value: s._id,
          label: s.name_es,
        })));
      } catch (e) {
        console.error("Error loading base catalogs:", e);
      }
    })();
  }, []);

  // Dependientes por especie: breeds
  const loadDependentCatalogs = async (species_id) => {
    if (!species_id) {
      setBreedOpts([]);
      setAgeCatOpts([]);
      return;
    }
    try {
      const bRes = await fetchJSON(`${API}/breeds?species_id=${species_id}&active=true`);
      const breeds = bRes?.data || bRes || [];
      setBreedOpts(breeds.map((b) => ({ value: b._id, label: b.name_es })));
    } catch (e) {
      console.error("Error loading breeds:", e);
      setBreedOpts([]);
    }
  };

  // --- Dropzone
  const onDrop = useCallback(
    async (acceptedFiles) => {
      if (previews.length + acceptedFiles.length > 8) {
        alert(t("images.max_limit") || "Máximo 8 imágenes permitidas");
        return;
      }
      const validMime = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
      const validFiles = acceptedFiles.filter((f) => validMime.includes(f.type));

      const newPreviews = await Promise.all(
        validFiles.map(async (file, index) => ({
          id: `${Date.now()}-${index}`,
          file,
          preview: URL.createObjectURL(file),
          base64: await fileToBase64(file),
          name: file.name,
          type: file.type,
          origin: "new",
        }))
      );

      setPreviews((prev) => [...prev, ...newPreviews]);
    },
    [previews]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [],
      "image/png": [],
      "image/webp": [],
      "image/heic": [],
      "image/heif": [],
    },
    multiple: true,
    maxSize: 25 * 1024 * 1024,
    onDropRejected: (rejections) => {
      const reasons = rejections.flatMap((r) => r.errors.map((e) => e.message));
      console.warn("Rechazados:", rejections);
      alert(reasons.join("\n") || "Archivo no válido");
    },
  });

  // Borrar preview
  const removeImage = (index) => setPreviews((prev) => prev.filter((_, i) => i !== index));

  // Limpieza blobs
  useEffect(() => {
    return () => {
      previews.forEach((p) => {
        if (p.preview?.startsWith("blob:")) URL.revokeObjectURL(p.preview);
      });
    };
  }, [previews]);

  // --- Cámara (nativa)
  const handleCameraPick = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) onDrop(files);
    e.target.value = ""; // permite repetir captura
  };

  // --- Cámara (in-app)
  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setShowCam(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 50);
    } catch (err) {
      console.error("No se pudo abrir la cámara:", err);
      alert(
        t("camera.open_error") ||
        "No se pudo abrir la cámara. Prueba el botón Hacer foto (nativo) o revisa permisos."
      );
    }
  };

  const closeCamera = () => {
    setShowCam(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video) return;

    const size = Math.min(video.videoWidth, video.videoHeight) || 1080;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    // recorte 1:1 centrado
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    const file = new File([blob], `cam_${Date.now()}.jpg`, { type: "image/jpeg" });

    await onDrop([file]);
    closeCamera();
  };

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
                if (!values.species_id) {
                  alert(t("animals.validation.species") || "Selecciona una especie.");
                  return;
                }
                if (values.age === "" || Number.isNaN(Number(values.age))) {
                  alert(t("animals.validation.age") || "Indica la edad (en años).");
                  return;
                }

                const formData = new FormData();
                const payload = {
                  name: values.name,
                  species_id: values.species_id,
                  breed_id: values.breed_id || null,
                  size_id: values.size_id || null,
                  age: Number(values.age),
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
                  shelter_id: userData?._id,
                };

                Object.entries(payload).forEach(([k, v]) => formData.append(k, v));

                previews.forEach((img) => {
                  if (img.file instanceof File) formData.append("images", img.file);
                });

                // usa tu helper con FormData (maneja auth + refresh)
                const res = await fetch(`${API}/animals/add`, {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`, // 👈 si tu fetchJSON ya añade auth, puedes quitar esta parte
                  },
                  body: formData,
                });

                const data = await res.json();

                // 🚫 Caso especial: palabras inapropiadas → 422
                if (res.status === 422 || data.code === "BAD_WORDS_DETECTED") {
                  showToastError(
                    data.error || data.message || t("animals.inappropriate_words") || "El texto contiene palabras inapropiadas."
                  );
                  return;
                }

                // ❌ Otros errores
                if (!res.ok) {
                  showToastError(data.error || data.message || t("animals.error_message") || "Error al guardar el animal.");
                  return;
                }

                // ✅ Éxito
                setSuccessMessage(t("animals.success_message") || "Animal guardado con éxito");
                resetForm();
                setPreviews([]);
                localStorage.removeItem("newAnimalForm");

              } catch (error) {
                console.error(error);
                alert(t("animals.error_message"));
              }
            }}
          >
            {({ values }) => (
              <Form className="needs-validation" noValidate>
                <CatalogEffects
                  loadDependentCatalogs={loadDependentCatalogs}
                  useAgeCategory={useAgeCategory}
                  ageCatOpts={ageCatOpts}
                />

                {/* --- Campos principales (igual que tenías) --- */}
                <div className="row g-4">
                  <div className="col-12 col-lg-12">
                    <div className="row g-3">
                      <div className="col-12 col-md-4">
                        <div className="form-floating">
                          <Field name="name" className="form-control" placeholder={t("pet.name")} />
                          <label htmlFor="name">{t("pet.name")}</label>
                        </div>
                      </div>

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

                      <div className="col-12 col-md-4">
                        <div className="form-floating">
                          <Field name="breed_id" as="select" className="form-select" disabled={breedOpts.length === 0}>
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

                      <div className="col-12 col-md-2">
                        <div className="form-floating">
                          <Field name="age" type="number" step="0.1" min="0" className="form-control" />
                          <label htmlFor="age">{t("pet.age")} (años)</label>
                        </div>
                      </div>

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

                      <div className="col-12 col-md-2">
                        <div className="form-floating">
                          <Field name="activity_level" as="select" className="form-select">
                            <option value="">{t("select.activity") || "Selecciona nivel"}</option>
                            <option value="low">{t("pet.activity.low") || "Bajo"}</option>
                            <option value="medium">{t("pet.activity.medium") || "Medio"}</option>
                            <option value="high">{t("pet.activity.high") || "Alto"}</option>
                          </Field>
                          <label htmlFor="activity_level">{t("pet.activityLevel") || "Nivel de actividad"}</label>
                        </div>
                      </div>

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
                            <Field type="checkbox" name="vaccinated" className="form-check-input" id="vaccinated" />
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

                          {/* Chip */}
                          <Field name="microchip">
                            {({ field }) =>
                              field.value && (
                                <div className="mt-2 mb-2">
                                  <label htmlFor="chip_number" className="form-label">
                                    {t("pet.chipNumber")}
                                  </label>
                                  <Field name="chip_number" className="form-control" placeholder={t("pet.chipNumber")} />
                                </div>
                              )
                            }
                          </Field>
                        </div>

                        <div className="col-12 col-sm-6">
                          <div className="form-check text-start">
                            <Field type="checkbox" name="dog_friendly" className="form-check-input" id="dog_friendly" />
                            <label htmlFor="dog_friendly" className="form-check-label">
                              {t("pet.dogFriendly")}
                            </label>
                          </div>

                          <div className="form-check text-start">
                            <Field type="checkbox" name="cat_friendly" className="form-check-input" id="cat_friendly" />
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

                          <Field name="has_special_needs">
                            {({ field }) =>
                              field.value && (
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
                              )
                            }
                          </Field>
                        </div>
                      </div>
                    </div>

                    <hr className="my-4" />
                    <h6>{t("pet.description") || "Descripción"}</h6>
                    <Field name="description">
                      {({ field }) => (
                        <textarea
                          {...field}
                          rows={3}
                          className="form-control"
                          placeholder={t("pet.description")}
                          style={{ overflow: "hidden", resize: "none" }}
                          onInput={(e) => {
                            e.target.style.height = "auto";
                            e.target.style.height = `${e.target.scrollHeight}px`;
                          }}
                        />
                      )}
                    </Field>
                    <small className="form-text">
                      {t("pet.description_help") ||
                        "Cuenta su carácter, rutinas, miedos o necesidades."}
                    </small>
                  </div>
                </div>

                {/* Imágenes */}
                <hr className="my-4" />
                <div className="d-flex align-items-center gap-2 mb-2">
                  <i className="bi bi-images text-primary" />
                  <h6 className="mb-0">{t("pet.images") || "Imágenes"}</h6>
                  <span className="text-secondary small">({previews.length}/8)</span>
                </div>

                {/* Controles de cámara (tiles modernos centrados) */}
                <div className="d-flex justify-content-center flex-wrap gap-3 mb-4">
                  {isMobile && (
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="btn border rounded-3 bg-light p-4 d-flex flex-column align-items-center shadow-sm"
                      style={{ width: "160px", height: "160px" }}
                    >
                      <i className="fa fa-camera text-primary mb-2" style={{ fontSize: "2rem" }} />
                      <span className="fw-semibold text-center">
                        {t("camera.takePhotoNative", { defaultValue: "Hacer foto" })}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openCamera}
                    className="btn border rounded-3 bg-light p-4 d-flex flex-column align-items-center shadow-sm"
                    style={{ width: "160px", height: "160px" }}
                  >
                    <i className="fa fa-video-camera text-secondary mb-2" style={{ fontSize: "2rem" }} />
                    <span className="fw-semibold text-center">
                      {t("camera.openCameraInApp", { defaultValue: "Abrir cámara" })}
                    </span>
                  </button>
                </div>

                {/* input oculto para cámara nativa */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple={false}
                  onChange={handleCameraPick}
                  style={{ display: "none" }}
                />

                {/* Dropzone */}
                <div
                  {...getRootProps({
                    className: `dropzone dz-hover mb-4 ${isDragActive ? "is-drag" : ""}`,
                  })}
                >
                  <input {...getInputProps()} />
                  <div className="text-center p-3 border rounded-3 bg-light image-upload-texts">
                    <i className="bi bi-cloud-arrow-up-fill fs-1 text-primary mb-2" />
                    <small className="mb-1 fw-semibold d-block">
                      {t("pet.addImage", {
                        defaultValue: "Arrastra o haz clic para subir imágenes",
                      })}
                    </small>
                    <small className="text-secondary d-block">
                      {t("pet.addImageIndications") || "Máx. 8 imágenes • Tamaño recomendado 1920×1080"}
                    </small>
                    <small className="d-block">
                      {t("pet.addImageIndications2") ||
                        "La fotografía debe estar centrada para una correcta visualización en la plataforma."}
                    </small>
                  </div>
                </div>

                {/* Grid de previews sortable */}
                <ReactSortable list={previews} setList={(newState) => setPreviews(newState)} className="row g-3">
                  {previews.map((img, index) => (
                    <div key={img.id} className="col-6 col-sm-4 col-md-3">
                      <div
                        className="position-relative rounded-3 border overflow-hidden bg-light preview-tile"
                        style={{ aspectRatio: "1 / 1" }}
                      >
                        <img
                          src={img.preview}
                          alt={`preview-${index}`}
                          className="w-100 h-100"
                          style={{ objectFit: "cover" }}
                        />
                        <button
                          type="button"
                          className="btn btn-light btn-sm position-absolute top-0 end-0 m-2 rounded-pill shadow-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeImage(index);
                          }}
                          title={t("common.remove") || "Eliminar"}
                        >
                          <i className="fa fa-trash" />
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
                          t("animals.clear_confirm") ||
                          "¿Seguro que quieres borrar todos los datos del formulario?"
                        )
                      ) {
                        setPreviews([]);
                        localStorage.removeItem("newAnimalForm");
                      }
                    }}
                  >
                    <i className="bi bi-trash me-1" />
                    {t("animals.clear_form") || "Limpiar formulario"}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>

      {/* Modal cámara in-app */}
      <Modal show={showCam} onHide={closeCamera} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{t("camera.title") || "Tomar foto"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="ratio ratio-4x3 bg-dark rounded">
            <video
              ref={videoRef}
              playsInline
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <div className="form-text mt-2">
            {t("camera.hint") ||
              "Consejo: mantén el animal centrado. La imagen se guardará en 1:1 para cuadrar con las tarjetas."}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeCamera}>
            {t("common.cancel", { defaultValue: "Cancelar" })}
          </Button>
          <Button variant="primary" onClick={capturePhoto}>
            <i className="fa fa-camera me-1" />
            {t("camera.capture") || "Capturar"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Toast simple */}
      <div aria-live="polite" aria-atomic="true" className="position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
        <div
          className={`toast align-items-center text-bg-${toast.variant} border-0 ${toast.show ? "show" : "hide"
            }`}
          role="alert"
        >
          <div className="d-flex">
            <div className="toast-body">{toast.message}</div>
            <button
              type="button"
              className="btn-close btn-close-white me-2 m-auto"
              onClick={() => setToast({ show: false, message: "", variant: toast.variant })}
            ></button>
          </div>
        </div>
      </div>
      <footer className="text-center mt-3 small">
        © {new Date().getFullYear()} Azoopta. Todos los derechos reservados.
      </footer>
    </div>
  );
};

export default NewAnimalComponent;
