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
    shelter: {
      name: "",
      province: "",
      address: "",
      coords: ["", ""],
    },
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
    <div className="container-fluid mt-4">
      <h2>{t("animals.add_new")}</h2>
      <div className="card shadow-sm border-0">
        <div className="card-body">
          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          <Formik
            initialValues={initialValues}
            enableReinitialize={true}
            onSubmit={async (values, { resetForm }) => {
              try {
                const formData = new FormData();
                Object.entries(values).forEach(([key, value]) => {
                  if (key === "images") {
                    // Solo enviar archivos válidos
                    previews.forEach((img) => {
                      if (img.file instanceof File) {
                        formData.append("images[]", img.file);
                      }
                    });
                  } else if (typeof value === "object") {
                    formData.append(key, JSON.stringify(value));
                  } else {
                    formData.append(key, value);
                  }
                });

                const response = await fetch("http://localhost:3001/animals/add", {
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
           {({ values, setFieldValue, dirty , resetForm  }) => {
             usePrompt("Tienes cambios sin guardar. ¿Seguro que quieres salir?", dirty || previews.length > 0);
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

              const { getRootProps, getInputProps } = useDropzone({
                onDrop,
                accept: {
                  "image/jpeg": [],
                  "image/png": [],
                },
                multiple: true,
                maxSize: 6 * 1920 * 1080,
              });

              useEffect(() => {
                const formDirty = dirty || previews.length > 0;
              
                const handleBeforeUnload = (e) => {
                  if (formDirty) {
                    e.preventDefault();
                    e.returnValue = "Tienes cambios sin guardar. ¿Seguro que quieres salir?";
                  }
                };
              
                window.addEventListener("beforeunload", handleBeforeUnload);
                return () => {
                  window.removeEventListener("beforeunload", handleBeforeUnload);
                };
              }, [dirty, previews]);

              useEffect(() => {
                const handleUnload = () => {
                  const formDirty = dirty || previews.length > 0;
                  if (formDirty) {
                    localStorage.removeItem("newAnimalForm");
                  }
                };
              
                window.addEventListener("unload", handleUnload);
                return () => {
                  window.removeEventListener("unload", handleUnload);
                };
              }, [dirty, previews]);
              
              useEffect(() => {
                return () => {
                  previews.forEach((p) => URL.revokeObjectURL(p.preview));
                };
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
                <Form>
                  <div className="row">
                    <div className="col-md-6">
                      <label htmlFor="name">{t("pet.name")}</label>
                      <Field name="name" className="form-control mb-2" placeholder={t("pet.name")} />
                      <label htmlFor="arrival_date">{t("pet.arrivalDate")}</label>
                      <Field name="arrival_date" type="date" className="form-control mb-2" />
                      <div className="row">
                        <div className="col-md-4">
                          <label htmlFor="type">{t("pet.type")}</label>
                          <Field name="type" as="select" className="form-control mb-2">
                            <option value="">{t("select.type")}</option>
                            <option value="dog">Perro</option>
                            <option value="cat">Gato</option>
                            <option value="other">Otro</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="breed">{t("pet.breed")}</label>
                          <Field name="breed" as="select" className="form-control mb-2">
                            <option value="">{t("select.breed")}</option>
                            <option value="mestizo">Mestizo</option>
                            <option value="pastor_aleman">Pastor Alemán</option>
                            <option value="labrador">Labrador</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="size">{t("pet.size")}</label>
                          <Field name="size" as="select" className="form-control mb-2">
                            <option value="">{t("select.size")}</option>
                            <option value="small">Pequeño</option>
                            <option value="medium">Mediano</option>
                            <option value="large">Grande</option>
                          </Field>
                        </div>
                      </div>
                      <div className="row">
                        <div className="col-md-4">
                          <label htmlFor="age">{t("pet.age")}</label>
                          <Field name="age" as="select" className="form-control mb-2">
                            <option value="">{t("select.age")}</option>
                            {[...Array(30)].map((_, i) => (
                              <option key={i} value={i + 1}>{i + 1}</option>
                            ))}
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="gender">{t("pet.gender")}</label>
                          <Field name="gender" as="select" className="form-control mb-2">
                            <option value="">{t("select.gender")}</option>
                            <option value="male">Macho</option>
                            <option value="female">Hembra</option>
                          </Field>
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="activity_level">{t("pet.activityLevel")}</label>
                          <Field name="activity_level" as="select" className="form-control mb-2">
                            <option value="">{t("select.activityLevel")}</option>
                            <option value="low">Bajo</option>
                            <option value="medium">Medio</option>
                            <option value="high">Alto</option>
                          </Field>
                        </div>
                      </div>
                      <label htmlFor="description">{t("pet.description")}</label>
                      <Field name="description" as="textarea" className="form-control mb-2" placeholder={t("pet.description")} style={{ minHeight: "280px", width: "100%" }} />
                    </div>
                    <div className="col-md-6">
                      <div className="row">
                        <div className="col-6">
                          <label className="d-block">
                            <Field type="checkbox" name="neutered" /> {t("pet.neutered")}
                          </label>
                          <label className="d-block">
                            <Field type="checkbox" name="vaccinated" /> {t("pet.vaccinated")}
                          </label>
                          <label className="d-block">
                            <Field type="checkbox" name="microchip" /> {t("pet.microchip")}
                          </label>
                          {values.microchip && (
                            <>
                              <label htmlFor="chip_number">{t("pet.chipNumber")}</label>
                              <Field name="chip_number" className="form-control mb-2" placeholder={t("pet.chipNumber")} />
                            </>
                          )}
                        </div>
                        <div className="col-6">
                          <label className="d-block">
                            <Field type="checkbox" name="dog_friendly" /> {t("pet.dogFriendly")}
                          </label>
                          <label className="d-block">
                            <Field type="checkbox" name="cat_friendly" /> {t("pet.catFriendly")}
                          </label>
                          <label className="d-block mb-2">
                            <Field type="checkbox" name="has_special_needs" /> {t("pet.specialNeedsBadge")}
                          </label>
                          {values.has_special_needs && (
                            <>
                              <label htmlFor="special_needs">{t("pet.specialNeeds")}</label>
                              <Field
                                as="textarea"
                                name="special_needs"
                                className="form-control mb-2"
                                placeholder={t("pet.specialNeeds")}
                                style={{ minHeight: "180px", width: "100%" }}
                              />
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <hr />
                  <h6>{t("pet.images") || "Imágenes"}</h6>
                  <div
                    {...getRootProps({
                      className:
                        "dropzone border border-dashed border-2 rounded p-4 mb-4 text-center bg-light",
                    })}
                    style={{ cursor: "pointer" }}
                  >
                    <input {...getInputProps()} />
                    <div>
                      <i className="bi bi-cloud-arrow-up-fill fs-1 text-primary mb-2" />
                      <p className="mb-0">
                        {t("pet.addImage") || "Arrastra o haz clic para subir imágenes JPG/PNG (máx. 2MB)"}
                      </p>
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
                      <div
                        key={img.id}
                        className="col-6 col-md-3 position-relative"
                        style={{ transition: "transform 0.2s" }}
                      >
                        <div className="shadow-sm rounded overflow-hidden border position-relative">
                          <img
                            src={img.preview}
                            alt={`preview-${index}`}
                            className="img-fluid"
                            style={{  width: "100%" }}
                          />
                          <button
                            type="button"
                            className="btn btn-sm btn-danger position-absolute"
                            style={{
                              top: "5px",
                              right: "5px",
                              width: "24px",
                              height: "24px",
                              padding: 0,
                              lineHeight: "1",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "16px",
                              borderRadius: "50%",
                              zIndex: 2,
                            }}
                            onClick={(e) => {
                              e.stopPropagation(); 
                              removeImage(index);
                            }}
                            
                          >
                            <i className="fa fa-trash" ></i>
                          </button>
                        </div>
                      </div>
                    ))}
                  </ReactSortable>
                  </div>



                  <div className="mt-4 d-flex gap-2">
                    <button type="submit" className="btn btn-primary">
                      {t("animals.save")}
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      onClick={() => {
                        if (window.confirm("¿Seguro que quieres borrar todos los datos del formulario?")) {
                          setPreviews([]);
                          localStorage.removeItem("newAnimalForm");
                          resetForm(); // restablece todos los campos
                        }
                      }}
                    >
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
