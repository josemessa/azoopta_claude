import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  useCallback,
} from "react";
import { Modal, Spinner, Button } from "react-bootstrap";
import { Formik, Form, Field, useFormikContext } from "formik";
import { useTranslation } from "react-i18next";
import { useDropzone } from "react-dropzone";
import { ReactSortable } from "react-sortablejs";
import { useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import { useToast } from "../../customHooks/useToast";
import Loader from "../../common/Loader";

const API = import.meta.env.VITE_API_URL;

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
  });

// === Estados ===
const STATUS = Object.freeze({
  DRAFT: 0,
  AVAILABLE: 1,
  RESERVED: 2,
  ADOPTED: 3,
  MEDICAL: 4,
});

const STATUS_FALLBACK = {
  [STATUS.DRAFT]: "Borrador",
  [STATUS.AVAILABLE]: "Disponible",
  [STATUS.RESERVED]: "En proceso",
  [STATUS.ADOPTED]: "Adoptado",
  [STATUS.MEDICAL]: "Médico",
};

const normId = (v) => {
  if (!v) return "";
  if (typeof v === "object" && v._id) return String(v._id);
  return String(v);
};

// --- Componente para sincronizar values.images con previews (cumpliendo Rules of Hooks)
function SyncImagesFromPreviews({ previews }) {
  const { setFieldValue } = useFormikContext();
  useEffect(() => {
    const files = previews
      .filter((p) => p.origin === "new" && p.file instanceof File)
      .map((p) => p.file);
    setFieldValue("images", files);
  }, [previews, setFieldValue]);
  return null;
}

const EditAnimalComponent = () => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);

  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { userData } = useSelector((state) => state.auth || {});

  const STATUS_TKEY = {
    [STATUS.DRAFT]: "animals.status.draft",
    [STATUS.AVAILABLE]: "animals.status.available",
    [STATUS.RESERVED]: "animals.status.reserved",
    [STATUS.ADOPTED]: "animals.status.adopted",
    [STATUS.MEDICAL]: "animals.status.medical",
  };
  const statusLabel = (s) => {
    if (s === null || s === undefined) return "";
    const key = STATUS_TKEY[s];
    const fallback = STATUS_FALLBACK[s] || "";
    return key ? t(key, { defaultValue: fallback }) : fallback;
  };

  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [breedOpts, setBreedOpts] = useState([]);
  const [sizeOpts, setSizeOpts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  const [previews, setPreviews] = useState([]);
  const [initial, setInitial] = useState(null);

  const [showConfirm, setShowConfirm] = useState(false);
  const pendingSubmitRef = useRef(null);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // --- Cámara: refs/estado
  const cameraInputRef = useRef(null);
  const [showCam, setShowCam] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const firstImageUrl = (img) => {
    if (!img) return "";
    if (/^https?:\/\//i.test(img)) return img;
    return `${API}/uploads/animals/${img}`;
  };

  const getStatusUI = (s) => {
    switch (Number(s)) {
      case STATUS.AVAILABLE:
        return { bg: "bg-success", icon: "fa-check-circle" };
      case STATUS.RESERVED:
        return { bg: "bg-warning", icon: "fa-clock" };
      case STATUS.ADOPTED:
        return { bg: "bg-primary", icon: "fa-heart" };
      case STATUS.MEDICAL:
        return { bg: "bg-danger", icon: "fa-medkit" };
      case STATUS.DRAFT:
      default:
        return { bg: "bg-secondary", icon: "fa-file-text-o" };
    }
  };

  // Cargar catálogos base
  useEffect(() => {
    (async () => {
      try {
        const [spRes, szRes] = await Promise.all([
          fetchJSON(`${API}/species?active=true`),
          fetchJSON(`${API}/sizes?active=true`),
        ]);
        setSpeciesOpts(
          (spRes.data || spRes || []).map((s) => ({
            value: String(s._id),
            label: s.name_es || s.key,
          }))
        );
        setSizeOpts(
          (szRes.data || szRes || []).map((s) => ({
            value: String(s._id),
            label: s.name_es,
          }))
        );
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar los catálogos");
      }
    })();
  }, []);

  // Cargar razas de una especie (con opción de reset)
  const loadBreeds = async (
    species_id,
    setFieldValue,
    { reset = false, ensureValue } = {}
  ) => {
    if (!species_id) {
      setBreedOpts([]);
      if (reset && setFieldValue) setFieldValue("breed_id", "");
      return;
    }
    try {
      const bRes = await fetchJSON(
        `${API}/breeds?species_id=${species_id}&active=true`
      );
      const breeds = bRes?.data || bRes || [];
      setBreedOpts(
        breeds.map((b) => ({ value: String(b._id), label: b.name_es }))
      );

      if (reset && setFieldValue) {
        setFieldValue("breed_id", "");
      } else if (ensureValue) {
        // si traemos un breed de DB, lo mantenemos solo si existe en el catálogo
        const exists = breeds.some(
          (b) => String(b._id) === String(ensureValue)
        );
        if (!exists && setFieldValue) setFieldValue("breed_id", "");
      }
    } catch (e) {
      console.error("Error loading breeds:", e);
      setBreedOpts([]);
      if (reset && setFieldValue) setFieldValue("breed_id", "");
    }
  };

  // Cargar datos del animal
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await fetchJSON(`${API}/animals/${id}`);
        const a = res.data || res;

        const statusValue =
          typeof a.status === "number"
            ? a.status
            : a.available === true
            ? STATUS.AVAILABLE
            : STATUS.DRAFT;

        const initialValues = {
          name: a.name || "",
          species_id: normId(a.species_id),
          breed_id: normId(a.breed_id),
          size_id: normId(a.size_id),
          age: a.age ?? "",
          age_category_id: normId(a.age_category_id),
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
          status: statusValue,
          images: [],
          shelter_id: normId(a.shelter_id) || normId(userData?._id),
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
            rawValue: img,
          }))
        );

        // Cargar razas de la especie inicial SIN reset y conservando breed si existe
        if (initialValues.species_id) {
          await loadBreeds(initialValues.species_id, null, {
            reset: false,
            ensureValue: initialValues.breed_id,
          });
        } else {
          setBreedOpts([]);
        }

        setLoading(false);
      } catch (e) {
        console.error(e);
        setErr("No se pudo cargar el animal");
        setLoading(false);
      }
    })();
  }, [id, userData?._id]);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    variant: "danger",
  });

  const showToastError = (message, variant = "danger") => {
    setToast({ show: true, message, variant });
    setTimeout(() => setToast({ show: false, message: "", variant }), 3000);
  };

  // --- Dropzone (a nivel superior; reglas de hooks)
  const onDrop = useCallback(
    async (acceptedFiles) => {
      const maxTotal = 8;
      if (previews.length + acceptedFiles.length > maxTotal) {
        alert(`Máximo ${maxTotal} imágenes permitidas`);
        return;
      }
      const validFiles = acceptedFiles.filter((file) =>
        ["image/jpeg", "image/png", "image/webp"].includes(file.type)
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
    },
    [previews]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/jpeg": [], "image/png": [], "image/webp": [] },
    multiple: true,
    maxSize: 15 * 1024 * 1024,
    onDropRejected: (rejections) => {
      const reasons = rejections.flatMap((r) => r.errors.map((e) => e.message));
      console.warn("Rechazados:", rejections);
      alert(reasons.join("\n") || "Archivo no válido");
    },
  });

  // --- Cámara (nativo)
  const handleCameraPick = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) onDrop(files);
    e.target.value = ""; // permite volver a abrir y sacar otra
  };

  // --- Cámara (in-app getUserMedia)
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

    // recorte cuadrado centrado
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) / 2;
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92)
    );
    const file = new File([blob], `cam_${Date.now()}.jpg`, {
      type: "image/jpeg",
    });

    await onDrop([file]);
    closeCamera();
  };

  // Envío al servidor
  const doSubmit = async (values, { setSubmitting }) => {
    try {
      const formData = new FormData();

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
        special_needs: values.has_special_needs
          ? values.special_needs || ""
          : "",
        arrival_date: values.arrival_date || "",
        status: Number(values.status),
        shelter_id: values.shelter_id || normId(userData?._id) || "",
      };

      Object.entries(payload).forEach(([k, v]) => {
        if (v === null || v === undefined) formData.append(k, "");
        else formData.append(k, v);
      });

      // Imágenes EXISTENTES que se mantienen
      const keepImages = previews
        .filter((p) => p.origin === "existing")
        .map((p) => p.rawValue);

      formData.append("keep_images_present", "1");
      formData.append("keep_images", JSON.stringify(keepImages)); // ✅ JSON

      // Nuevas
      previews
        .filter((p) => p.origin === "new" && p.file instanceof File)
        .forEach((p) => formData.append("images", p.file));

      if (
        keepImages.length === 0 &&
        previews.every((p) => p.origin !== "new")
      ) {
        showToastError(
          t("animals.need_one_image") ||
            "Añade al menos una imagen antes de guardar."
        );
        setSubmitting(false);
        return;
      }

       const res = await fetch(`${API}/animals/${id}`, {
      method: "PUT",
      body: formData,
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
      },
    });

    const data = await res.json();

    // 🚫 Caso especial: palabrotas → 422
    if (res.status === 422 || data.code === "BAD_WORDS_DETECTED") {
      showToastError(
        data.error ||
          data.message ||
          "El texto contiene palabras inapropiadas. Revísalo antes de guardar."
      );
      setSubmitting(false);
      return;
    }

    // ❌ Otros errores
    if (!res.ok) {
      showToastError(
        data.error || data.message || "No se pudo actualizar el animal."
      );
      setSubmitting(false);
      return;
    }

    // ✅ Éxito
    setSuccessMessage(
      t("animals.updated_ok", {
        defaultValue: "Animal actualizado correctamente",
      })
    );
    setShowSuccess(true);
    setTimeout(() => navigate(`/pet/${id}`), 3000);
  } catch (e) {
    console.error(e);
    showToastError(
      t("animals.error_update", {
        defaultValue: "No se pudo actualizar el animal",
      })
    );
  } finally {
    setSubmitting(false);
  }
};

  const handleSubmit = (values, helpers) => {
    const oldStatus = Number(initial?.status ?? STATUS.AVAILABLE);
    const newStatus = Number(values.status);
    if (oldStatus !== newStatus) {
      pendingSubmitRef.current = {
        values: { ...values, status: newStatus },
        helpers,
      };
      setShowConfirm(true);
    } else {
      doSubmit({ ...values, status: newStatus }, helpers);
    }
  };

  const removeImageAt = (index) => {
    // 👉 Evita borrar la última imagen
    if (previews.length <= 1) {
      showToastError(
        t("animals.at_least_one_photo") || "Debe haber al menos una foto."
      );
      return;
    }
    setPreviews((prev) => prev.filter((_, i) => i !== index));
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
        status: STATUS.AVAILABLE,
        images: [],
        shelter_id: normId(userData?._id),
      },
    [initial, userData?._id]
  );

  // Limpieza blobs
  useEffect(() => {
    return () => {
      previews.forEach((p) => {
        if (p.preview?.startsWith("blob:")) URL.revokeObjectURL(p.preview);
      });
    };
  }, [previews]);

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
      <div className="d-flex align-items-center justify-content-start mb-3">
        <div className="w-100 text-center">
          <h3 className="mb-1">
            {t("animals.edit", { defaultValue: "Editar animal" })}
          </h3>
          <p className="text-secondary mb-0">
            {t("animals.edit_subtitle", {
              defaultValue: "Actualiza los datos y las fotos (máx. 8).",
            })}
          </p>
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-header bg-white py-3">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-journal-text fs-5 text-primary" />
            <span className="fw-semibold">
              {t("animals.basic_info", { defaultValue: "Información básica" })}
            </span>
          </div>
        </div>

        <div className="card-body">
          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          <Formik
            initialValues={initialValues}
            enableReinitialize
            onSubmit={handleSubmit}
          >
            {({ isSubmitting, setFieldValue }) => (
              <Form className="needs-validation" noValidate>
                {/* Sincroniza values.images con previews */}
                <SyncImagesFromPreviews previews={previews} />

                <div className="row g-4">
                  <div className="col-12 col-md-4">
                    <div className="form-floating">
                      <Field name="status" as="select" className="form-select">
                        <option value={STATUS.DRAFT}>
                          {statusLabel(STATUS.DRAFT)}
                        </option>
                        <option value={STATUS.AVAILABLE}>
                          {statusLabel(STATUS.AVAILABLE)}
                        </option>
                        <option value={STATUS.RESERVED}>
                          {statusLabel(STATUS.RESERVED)}
                        </option>
                        <option value={STATUS.ADOPTED}>
                          {statusLabel(STATUS.ADOPTED)}
                        </option>
                        <option value={STATUS.MEDICAL}>
                          {statusLabel(STATUS.MEDICAL)}
                        </option>
                      </Field>
                      <label htmlFor="status">
                        {t("animals.statusselect", { defaultValue: "Estado" })}
                      </label>
                    </div>
                  </div>

                  <div className="col-12 col-lg-12">
                    <div className="row g-3">
                      {/* Nombre */}
                      <div className="col-12 col-md-4">
                        <div className="form-floating">
                          <Field
                            name="name"
                            className="form-control"
                            placeholder={t("pet.name")}
                          />
                          <label htmlFor="name">{t("pet.name")}</label>
                        </div>
                      </div>

                      {/* Especie */}
                      <div className="col-12 col-md-4">
                        <div className="form-floating">
                          <Field
                            name="species_id"
                            as="select"
                            className="form-select"
                            onChange={(e) => {
                              const v = e.target.value;
                              setFieldValue("species_id", v);
                              loadBreeds(v, setFieldValue, { reset: true });
                            }}
                          >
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
                                ? t("select.noBreedsAvailable", {
                                    defaultValue: "No disponible",
                                  })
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
                          <Field
                            name="size_id"
                            as="select"
                            className="form-select"
                          >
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
                          <Field
                            name="age"
                            type="number"
                            step="0.1"
                            min="0"
                            className="form-control"
                          />
                          <label htmlFor="age">{t("pet.age")} (años)</label>
                        </div>
                      </div>

                      {/* Género */}
                      <div className="col-12 col-md-2">
                        <div className="form-floating">
                          <Field
                            name="gender"
                            as="select"
                            className="form-select"
                          >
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
                          <Field
                            name="activity_level"
                            as="select"
                            className="form-select"
                          >
                            <option value="low">
                              {t("pet.activity.low", { defaultValue: "Bajo" })}
                            </option>
                            <option value="medium">
                              {t("pet.activity.medium", {
                                defaultValue: "Medio",
                              })}
                            </option>
                            <option value="high">
                              {t("pet.activity.high", { defaultValue: "Alto" })}
                            </option>
                          </Field>
                          <label htmlFor="activity_level">
                            {t("pet.activityLevel", {
                              defaultValue: "Nivel de actividad",
                            })}
                          </label>
                        </div>
                      </div>

                      {/* Fecha llegada */}
                      <div className="col-12 col-md-2">
                        <div className="form-floating">
                          <Field
                            name="arrival_date"
                            type="date"
                            className="form-control"
                          />
                          <label htmlFor="arrival_date">
                            {t("pet.arrivalDate")}
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Checks */}
                    <div className="col-12 mt-3">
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

                          <Field name="microchip">
                            {({ field }) =>
                              field.value && (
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
                              )
                            }
                          </Field>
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

                          <Field name="has_special_needs">
                            {({ field }) =>
                              field.value && (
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
                              )
                            }
                          </Field>
                        </div>
                      </div>
                    </div>

                    <hr className="my-4" />
                    <h6>
                      {t("pet.description", { defaultValue: "Descripción" })}
                    </h6>
                    <div className="p-3">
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
                      <div className="form-text">
                        {t("pet.description_help", {
                          defaultValue:
                            "Cuenta su carácter, rutinas, miedos o necesidades.",
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Imágenes */}
                <hr className="my-4" />
                <div className="d-flex align-items-center gap-2 mb-2">
                  <i className="bi bi-images text-primary" />
                  <h6 className="mb-0">
                    {t("pet.images", { defaultValue: "Imágenes" })}
                  </h6>
                  <span className="text-secondary small">
                    ({previews.length}/8)
                  </span>
                </div>

                {/* Controles de cámara */}
                <div className="d-flex justify-content-center flex-wrap gap-3 mb-4">
                  {/* Botón cámara nativa */}
                  {isMobile && (
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="btn border rounded-3 bg-light p-4 d-flex flex-column align-items-center shadow-sm"
                      style={{ width: "160px", height: "160px" }}
                    >
                      <i
                        className="fa fa-camera text-primary mb-2"
                        style={{ fontSize: "2rem" }}
                      />
                      <span className="fw-semibold text-center">
                        {t("camera.takePhotoNative", {
                          defaultValue: "Hacer foto",
                        })}
                      </span>
                    </button>
                  )}

                  {/* Botón cámara in-app */}
                  <button
                    type="button"
                    onClick={openCamera}
                    className="btn border rounded-3 bg-light p-4 d-flex flex-column align-items-center shadow-sm"
                    style={{ width: "160px", height: "160px" }}
                  >
                    <i
                      className="fa fa-video-camera text-secondary mb-2"
                      style={{ fontSize: "2rem" }}
                    />
                    <span className="fw-semibold text-center">
                      {t("camera.openCameraInApp", {
                        defaultValue: "Abrir cámara",
                      })}
                    </span>
                  </button>
                </div>

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple={false}
                  onChange={handleCameraPick}
                  style={{ display: "none" }}
                />

                <div
                  {...getRootProps({
                    className: `dropzone dz-hover mb-3 ${
                      isDragActive ? "is-drag" : ""
                    }`,
                  })}
                >
                  <input {...getInputProps()} />
                  <div className="text-center p-3 border rounded-3 bg-light image-upload-texts">
                    <i className="bi bi-cloud-arrow-up-fill fs-1 text-primary mb-2" />
                    <small className="mb-1 fw-semibold d-block">
                      {t("pet.addImage", {
                        defaultValue:
                          "Arrastra o haz clic para subir imágenes JPG/PNG/WebP",
                      })}
                    </small>
                    <small className="text-secondary d-block">
                      {t("pet.addImageIndications") ||
                        "Máx. 8 imágenes • Tamaño recomendado 1920×1080 • Hasta ~15MB/imagen"}
                    </small>
                    <small className="d-block">
                      {t("pet.addImageIndications2") ||
                        "La fotografía debe estar centrada para una correcta visualización en la plataforma."}
                    </small>
                  </div>
                </div>

                <ReactSortable
                  list={previews}
                  setList={(newState) => setPreviews(newState)}
                  className="row g-3"
                >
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
                        {img.origin === "existing" && (
                          <span className="badge bg-secondary position-absolute start-0 top-0 m-2">
                            {t("common.existing", {
                              defaultValue: "Existente",
                            })}
                          </span>
                        )}
                        <button
                          type="button"
                          className="btn btn-light btn-sm position-absolute top-0 end-0 m-2 rounded-pill shadow-sm"
                          title={t("common.remove", {
                            defaultValue: "Eliminar",
                          })}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeImageAt(index);
                          }}
                        >
                          <i className="fa fa-trash" />
                        </button>
                      </div>
                    </div>
                  ))}
                </ReactSortable>

                <div className="mt-4 d-flex flex-wrap gap-2">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={isSubmitting || previews.length === 0}
                  >
                    <i className="bi bi-check2-circle me-1" />
                    {t("animals.save_changes", {
                      defaultValue: "Guardar cambios",
                    })}
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => navigate(-1)}
                  >
                    <i className="bi bi-arrow-left me-1" />
                    {t("common.cancel", { defaultValue: "Volver" })}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>

      {/* Modal confirmación de estado */}
      <Modal
        show={showConfirm}
        onHide={() => {
          setShowConfirm(false);
          pendingSubmitRef.current?.helpers?.setSubmitting(false);
          pendingSubmitRef.current = null;
        }}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {t("common.confirm_status_change", {
              defaultValue: "Confirmar cambio de estado",
            })}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {(() => {
            const pending = pendingSubmitRef.current;
            const targetStatus = pending ? Number(pending.values.status) : null;
            const oldStatus = Number(initial?.status ?? STATUS.AVAILABLE);
            const oldLabel = statusLabel(oldStatus);
            const newLabel = statusLabel(targetStatus);
            const willBeVisible = targetStatus === STATUS.AVAILABLE;

            return (
              <>
                <p className="mt-2 text-center mb-3">
                  {t("animals.confirm_status_change_text", {
                    from: oldLabel,
                    to: newLabel,
                    defaultValue: `Vas a cambiar el estado de "${oldLabel}" a "${newLabel}".`,
                  })}
                </p>
                <div className="d-flex align-items-center justify-content-center gap-2 mb-3">
                  <span className={`badge ${getStatusUI(oldStatus).bg}`}>
                    <i
                      className={`fa ${getStatusUI(oldStatus).icon} me-1`}
                      aria-hidden="true"
                    />
                    {oldLabel}
                  </span>
                  <i className="fa fa-arrow-right" aria-hidden="true" />
                  <span className={`badge ${getStatusUI(targetStatus).bg}`}>
                    <i
                      className={`fa ${getStatusUI(targetStatus).icon} me-1`}
                      aria-hidden="true"
                    />
                    {newLabel}
                  </span>
                </div>
                <p className="text-center text-muted mb-0">
                  {willBeVisible
                    ? t("animals.visibility_after_change_visible", {
                        defaultValue:
                          "Tras el cambio, el animal pasará a estar visible en la plataforma.",
                      })
                    : t("animals.visibility_after_change_hidden", {
                        defaultValue:
                          "Tras el cambio, el animal no será visible en la plataforma.",
                      })}
                </p>
              </>
            );
          })()}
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
            {t("common.cancel", { defaultValue: "Cancelar" })}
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
            {t("common.confirm", { defaultValue: "Sí, continuar" })}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal de cámara in-app */}
      <Modal show={showCam} onHide={closeCamera} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Tomar foto</Modal.Title>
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
            Consejo: mantén el animal centrado. Se guardará en 1:1 para cuadrar
            con las tarjetas.
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeCamera}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={capturePhoto}>
            <i className="bi bi-camera me-1" />
            Capturar
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal de éxito */}
      <Modal show={showSuccess} onHide={() => navigate(`/pet/${id}`)} centered>
        <Modal.Body className="text-center">
          <div className="d-flex flex-column align-items-center">
            <Spinner
              animation="border"
              variant="primary"
              role="status"
              className="mb-3"
            >
              <span className="visually-hidden">
                <Loader
                  show={true}
                  logo="/icon512.png"
                  text={t("profile.loading")}
                />
              </span>
            </Spinner>
            <div>
              {successMessage ||
                t("animals.success_update", {
                  defaultValue: "El animal se ha actualizado correctamente.",
                })}
            </div>
            <p className="mt-2 text-muted">
              {t("animals.redirecting", { defaultValue: "Redirigiendo ..." })}
            </p>
          </div>
        </Modal.Body>
      </Modal>

      {/* Toast simple */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="position-fixed top-0 end-0 p-3"
        style={{ zIndex: 9999 }}
      >
        <div
          className={`toast align-items-center text-bg-${
            toast.variant
          } border-0 ${toast.show ? "show" : "hide"}`}
          role="alert"
        >
          <div className="d-flex">
            <div className="toast-body">{toast.message}</div>
            <button
              type="button"
              className="btn-close btn-close-white me-2 m-auto"
              onClick={() =>
                setToast({ show: false, message: "", variant: toast.variant })
              }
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

export default EditAnimalComponent;
