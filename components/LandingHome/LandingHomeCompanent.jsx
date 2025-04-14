import React, { useState } from "react";
import { Form, Card, Button, Pagination } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { mockPets } from "../../src/mocks/animales-mock"; // importa desde archivo externo si lo separaste
import SummaryStats from "../SummaryStats/SummaryStatsComponent";

const LandingHome = () => {
  const { t } = useTranslation();

  const [filtros, setFiltros] = useState({
    tipo: "",
    provincia: "",
    ciudad: "",
    raza: "",
    tamaño: "",
    edad: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "tipo" && { raza: "" }),
    }));
    setCurrentPage(1); // reiniciar página si cambian filtros
  };

  const razas = () => {
    if (filtros.tipo === "Perro") return t("filters.breeds.dog", { returnObjects: true });
    if (filtros.tipo === "Gato") return t("filters.breeds.cat", { returnObjects: true });
    return [];
  };

  const animalesFiltrados = mockPets.filter((animal) => {
    return (
      (!filtros.tipo || animal.tipo === filtros.tipo) &&
      (!filtros.raza || animal.raza === filtros.raza) &&
      (!filtros.tamaño || animal.tamaño === filtros.tamaño) &&
      (!filtros.edad || animal.edad === filtros.edad)
    );
  });

  // Paginación
  const totalPages = Math.ceil(animalesFiltrados.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = animalesFiltrados.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  return (
    <>
    <SummaryStats/>
    <div className="container-fluid">
      <div className="row min-vh-100">
        {/* Filtros */}
        <div className="col-md-2 border-end bg-primary rounded-3 ">
          <h5 className="mt-4">{t("filters.title", "Filtrar búsqueda")}</h5>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>{t("filters.type")}</Form.Label>
              <Form.Select name="tipo" value={filtros.tipo} onChange={handleChange}>
                <option value="">{t("filters.all")}</option>
                <option value="Perro">{t("filters.dog")}</option>
                <option value="Gato">{t("filters.cat")}</option>
                <option value="Otro">{t("filters.other")}</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>{t("filters.province")}</Form.Label>
              <Form.Control name="provincia" value={filtros.provincia} onChange={handleChange} />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>{t("filters.city")}</Form.Label>
              <Form.Control name="ciudad" value={filtros.ciudad} onChange={handleChange} />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>{t("filters.breed")}</Form.Label>
              <Form.Select name="raza" value={filtros.raza} onChange={handleChange}>
                <option value="">{t("filters.all")}</option>
                {razas().map((raza) => (
                  <option key={raza} value={raza}>{raza}</option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>{t("filters.size")}</Form.Label>
              <Form.Select name="tamaño" value={filtros.tamaño} onChange={handleChange}>
                <option value="">{t("filters.all")}</option>
                <option value="Grande">{t("filters.sizes.large")}</option>
                <option value="Mediano">{t("filters.sizes.medium")}</option>
                <option value="Pequeño">{t("filters.sizes.small")}</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>{t("filters.age")}</Form.Label>
              <Form.Select name="edad" value={filtros.edad} onChange={handleChange}>
                <option value="">{t("filters.all")}</option>
                <option value="Cachorro">{t("filters.ages.puppy")}</option>
                <option value="Joven">{t("filters.ages.young")}</option>
                <option value="Adulto">{t("filters.ages.adult")}</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </div>

        {/* Resultados */}
        <div className="col-md-10">
            <h2>Ultimos peluditos esperando una familia</h2>
          <div className="row mt-4">
            {currentItems.length === 0 ? (
              <p>{t("filters.noResults", "No hay resultados con estos filtros.")}</p>
            ) : (
              currentItems.map((animal) => (
                <div key={animal.id} className="col-md-2 mb-4">
                  <div className="h-100 shadow-sm">
                    <Card.Img variant="top" src={animal.imagen} style={{ height: "200px", objectFit: "cover" }} />
                    <Card.Body>
                      <Card.Title>{animal.nombre}</Card.Title>
                      <Card.Text>
                        <strong>{t("filters.type")}:</strong> {animal.tipo} <br />
                        <strong>{t("filters.breed")}:</strong> {animal.raza} <br />
                        <strong>{t("filters.size")}:</strong> {animal.tamaño} <br />
                        <strong>{t("filters.age")}:</strong> {animal.edad}
                      </Card.Text>
                      <Button variant="primary" className="w-100">
                        {t("filters.viewMore", "Ver más")}
                      </Button>
                    </Card.Body>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <Pagination className="justify-content-center mt-4">
              {[...Array(totalPages)].map((_, index) => (
                <Pagination.Item
                  key={index}
                  active={index + 1 === currentPage}
                  onClick={() => handlePageChange(index + 1)}
                >
                  {index + 1}
                </Pagination.Item>
              ))}
            </Pagination>
          )}
        </div>
      </div>
    </div>
    </>
   
  );
};

export default LandingHome;
