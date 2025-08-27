import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Formik, Form, Field } from "formik";
import LanguageSelector from "../../common/LanguageSelector";
import defaultLogo from "../../src/assets/logo-noname.png"; // Ajusta la ruta si es diferente
import { loginSuccess } from "../../src/redux/slices/authSlice";
import { useNavigate } from "react-router-dom";

const ProfilePage = () => {
  const { t } = useTranslation();
  const { userData } = useSelector((state) => state.auth);
  const [isEditing, setIsEditing] = useState(false);
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();


  useEffect(() => {
    if (userData?.logo && !userData.logo.startsWith("blob:")) {
      setPreview(`http://localhost:3001${userData.logo}`);
    } else {
      setPreview(null);
    }
  }, [userData]);
  

  if (!userData) return <p>{t("profile.loading")}</p>;

  
const fields = [
  { name: "agency_type",  label: t("profile.agency_type") },
  { name: "name",         label: t("profile.name") },
  { name: "cif",          label: t("profile.cif"),          readOnly: true },   // ← bloqueado
  { name: "social_name",  label: t("profile.social_name"),  readOnly: true },   // ← bloqueado
  { name: "email",        label: t("profile.email") },
  { name: "phone",        label: t("profile.phone") },
  { name: "street",       label: t("profile.street") },
  { name: "street_number",label: t("profile.street_number") },
  { name: "postal_code",  label: t("profile.postal_code") },
  { name: "city",         label: t("profile.city"),         readOnly: true },   // ← bloqueado
  { name: "province",     label: t("profile.province"),     readOnly: true },   // ← bloqueado
];

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap mb-3">
        <h2 className="mb-2">{t("profile.title")}</h2>
        {!isEditing && (
          <button
            className="btn btn-outline-primary btn-sm d-flex align-items-center"
            onClick={() => setIsEditing(true)}
          >
            <i className="fas fa-edit me-2"></i> {t("profile.edit")}
          </button>
        )}
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-body">
        {successMessage && (
            <div className="alert alert-success" role="alert">
              {successMessage}
            </div>
          )}
          <Formik
            enableReinitialize
            initialValues={fields.reduce((acc, field) => {
              acc[field.name] = userData[field.name] || "";
              return acc;
            }, {})}
            onSubmit={async (values) => {
              try {
                const formData = new FormData();
            
                // Agrega todos los campos del formulario
                Object.entries(values).forEach(([key, value]) => {
                  formData.append(key, value);
                });
            
                // Si hay logo nuevo, lo agregamos
                if (logo) {
                  formData.append("logo", logo);
                }
            
                const response = await fetch(`http://localhost:3001/entity/update/${userData._id}`, {
                  method: "PUT",
                  headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                  },
                  body: formData,
                });
            
                if (!response.ok) throw new Error("Error al actualizar");
            
                const result = await response.json();
                const newToken = response.headers.get("refresh-short-token");           

                if (newToken) {
                  localStorage.setItem("token", newToken);
                }               
                localStorage.setItem("authData", JSON.stringify(result.data));

                dispatch(loginSuccess({
                      entity: result.data,
                      token: newToken,
                    }));
                setIsEditing(false);
                setSuccessMessage("Los cambios se han guardado correctamente.");
                setTimeout(() => {
                  setSuccessMessage("");
                  navigate("/profile")
                }, 3000); // El mensaje desaparecerá después de 5 segundos                
              } catch (err) {
                console.error("Error en la actualización:", err);
                alert("Hubo un error al guardar los datos.");
              }
            }}
            
          >
          
            {({ values }) => (
              
              <Form>
                <div className="container p-3 p-md-4">
                  <div className="row">
                    {/* Columna izquierda: formulario */}
                    <div className="col-md-8">
                      {fields.map((field) => (
                        <div
                          key={field.name}
                          className="d-flex align-items-center mb-2 flex-wrap"
                        >
                          <label
                            className="me-2 fw-semibold text-muted"
                            style={{ minWidth: "150px" }}
                          >
                            {field.label}:
                          </label>

                        {isEditing ? (
                          <Field
                            name={field.name}
                            className="form-control form-control-sm"
                            style={{ maxWidth: "300px" }}
                            readOnly={field.readOnly}           // prevención lógica
                            disabled={field.readOnly}           // prevención visual/UX
                            title={field.readOnly ? t("profile.readonly_hint") || "Este campo no puede editarse" : undefined}
                          />
                        ) : (
                          <span>{values[field.name] || "-"}</span>
                        )}
                        </div>
                      ))}

                      {isEditing && (
                        <div className="d-flex gap-2 mt-4">
                          <button type="submit" className="btn btn-sm btn-secondary">
                            {t("profile.save_changes")}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => setIsEditing(false)}
                          >
                            {t("profile.cancel")}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Columna derecha: imagen o subida */}
                    <div className="col-md-4 d-flex flex-column align-items-start mt-4 mt-md-0">
                      <label className="fw-semibold text-muted mb-2">
                        {t("profile.logo_label") || "Organization Logo"}
                      </label>

                      {isEditing ? (
                        <>
                          <input
                            type="file"
                            accept="image/png, image/jpeg"
                            className="form-control mb-2"
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) {
                                const objectUrl = URL.createObjectURL(file);
                                const img = new Image();
                                img.src = objectUrl;
                            
                                img.onload = () => {
                                  if (img.width > 1080 || img.height > 1080) {
                                    alert("La imagen debe tener 1080x1080 píxeles o menos.");
                                    e.target.value = null;
                                    URL.revokeObjectURL(objectUrl); // Limpieza
                                  } else {
                                    setPreview(objectUrl); // Blob para edición
                                    setLogo(file);
                                  }
                                };
                              }
                            }}
                            
                            
                          />
                          {preview && (
                            <img
                              src={preview}
                              alt="Preview"
                              className="img-thumbnail mt-2"
                              style={{ maxWidth: "200px", maxHeight: "200px" }}
                            />
                          )}
                        </>
                      ) : (
                        <img
                        src={preview || defaultLogo}
                        alt="Logo"
                        className="img-thumbnail mt-2"
                        style={{ maxWidth: "200px", maxHeight: "200px" }}
                      />

                      )}
                    </div>
                    <LanguageSelector />
                  </div>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
