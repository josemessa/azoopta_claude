import React, { useState } from "react";
import { Formik, Form, Field, FieldArray } from "formik";
import { useTranslation } from "react-i18next";

const NewAnimalComponent = () => {
  const { t } = useTranslation();
  const [successMessage, setSuccessMessage] = useState("");

  return (
    <div className="container mt-4">
      <h2>{t("animals.add_new")}</h2>
      <div className="card shadow-sm border-0">
        <div className="card-body">
          {successMessage && (
            <div className="alert alert-success">{successMessage}</div>
          )}

          <Formik
            initialValues={{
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
              images: [""],
              shelter: {
                name: "",
                province: "",
                address: "",
                coords: ["", ""],
              },
            }}
            onSubmit={async (values, { resetForm }) => {
              try {
                const response = await fetch("http://localhost:3001/animals/add", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                  },
                  body: JSON.stringify(values),
                });

                if (!response.ok) throw new Error("Error al guardar el animal");
                setSuccessMessage(t("animals.success_message"));
                resetForm();
              } catch (error) {
                console.error(error);
                alert(t("animals.error_message"));
              }
            }}
          >
            {({ values }) => (
              <Form>
                <div className="row">
                  <div className="col-md-6">
                    <Field name="name" className="form-control mb-2" placeholder={t("pet.name")} />
                    <Field name="type" className="form-control mb-2" placeholder={t("pet.type")} />
                    <Field name="breed" className="form-control mb-2" placeholder={t("pet.breed")} />
                    <Field name="size" className="form-control mb-2" placeholder={t("pet.size")} />
                    <Field name="age" type="number" className="form-control mb-2" placeholder={t("pet.age")} />
                    <Field name="gender" className="form-control mb-2" placeholder={t("pet.gender")} />
                    <Field name="description" as="textarea" className="form-control mb-2" placeholder={t("pet.description")} />
                    <Field name="activity_level" className="form-control mb-2" placeholder={t("pet.activityLevel")} />
                    <Field name="special_needs" className="form-control mb-2" placeholder={t("pet.specialNeeds")} />
                    <Field name="arrival_date" type="date" className="form-control mb-2" />
                  </div>

                  <div className="col-md-6">
                    <label className="d-block">
                      <Field type="checkbox" name="neutered" /> {t("pet.neutered")}
                    </label>
                    <label className="d-block">
                      <Field type="checkbox" name="vaccinated" /> {t("pet.vaccinated")}
                    </label>
                    <label className="d-block">
                      <Field type="checkbox" name="microchip" /> {t("pet.microchip")}
                    </label>
                    <Field name="chip_number" className="form-control mb-2" placeholder={t("pet.chipNumber")} />
                    <label className="d-block">
                      <Field type="checkbox" name="dog_friendly" /> {t("pet.dogFriendly")}
                    </label>
                    <label className="d-block">
                      <Field type="checkbox" name="cat_friendly" /> {t("pet.catFriendly")}
                    </label>  
                    <label className="d-block mb-2">
                    <Field type="checkbox" name="has_special_needs" />
                    {" "}{t("pet.specialNeedsBadge")} {/* Ej: "Necesidades especiales" */}
                    </label>

                    {values.has_special_needs && (
                    <Field
                        as="textarea"
                        name="special_needs"
                        className="form-control mb-2"
                        placeholder={t("pet.specialNeeds")}
                    />
                    )}             
                    </div>
                </div>                

                <hr />
                <h6>{t("pet.images") || "Imágenes"}</h6>
                <FieldArray name="images">
                  {({ push, remove }) => (
                    <>
                      {values.images.map((img, index) => (
                        <div key={index} className="d-flex align-items-center mb-2">
                          <Field
                            name={`images[${index}]`}
                            className="form-control me-2"
                            placeholder={t("pet.imageUrl")}
                          />
                          <button type="button" onClick={() => remove(index)} className="btn btn-danger btn-sm">
                            -
                          </button>
                        </div>
                      ))}
                      <button type="button" onClick={() => push("")} className="btn btn-secondary btn-sm">
                        {t("pet.addImage")}
                      </button>
                    </>
                  )}
                </FieldArray>

                <div className="mt-4">
                  <button type="submit" className="btn btn-primary">
                    {t("animals.save")}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
};

export default NewAnimalComponent;
