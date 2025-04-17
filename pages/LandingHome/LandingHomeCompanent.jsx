import React, { useState } from "react";
import { Form, Card, Button, Pagination } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { mockPets } from "../../src/mocks/animales-mock";
import SummaryStats from "../../components/SummaryStats/SummaryStatsComponent";
import { Link } from "react-router-dom";

const LandingHome = () => {
  const { t } = useTranslation();

  const [filtros, setFiltros] = useState({
    type: "",
    breed: "",
    size: "",
    ageCategory: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "type" && { breed: "" }),
    }));
    setCurrentPage(1);
  };

  const razas = () => {
    if (filtros.type === "Perro") return t("filters.breeds.dog", { returnObjects: true });
    if (filtros.type === "Gato") return t("filters.breeds.cat", { returnObjects: true });
    return [];
  };

  const getAgeCategory = (age) => {
    if (age < 1) return "Cachorro";
    if (age < 5) return "Joven";
    return "Adulto";
  };

  const animalesFiltrados = mockPets.filter((animal) => {
    const category = getAgeCategory(animal.age);
    return (
      (!filtros.type || animal.type === filtros.type) &&
      (!filtros.breed || animal.breed === filtros.breed) &&
      (!filtros.size || animal.size === filtros.size) &&
      (!filtros.ageCategory || filtros.ageCategory === category)
    );
  });

  const totalPages = Math.ceil(animalesFiltrados.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = animalesFiltrados.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  return (
    <>
      <SummaryStats />
      <div className="container-fluid">
        <div className="row min-vh-100">
          {/* Filtros */}
          <div className="col-md-2 border-end bg-light">
            <h5 className="mt-4">{t("filters.title")}</h5>
            <Form>
              <Form.Group className="mb-3">
                <Form.Label>{t("filters.type")}</Form.Label>
                <Form.Select name="type" value={filtros.type} onChange={handleChange}>
                  <option value="">{t("filters.all")}</option>
                  <option value="Perro">{t("filters.dog")}</option>
                  <option value="Gato">{t("filters.cat")}</option>
                  <option value="Otro">{t("filters.other")}</option>
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>{t("filters.breed")}</Form.Label>
                <Form.Select name="breed" value={filtros.breed} onChange={handleChange}>
                  <option value="">{t("filters.all")}</option>
                  {razas().map((raza) => (
                    <option key={raza} value={raza}>{raza}</option>
                  ))}
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>{t("filters.size")}</Form.Label>
                <Form.Select name="size" value={filtros.size} onChange={handleChange}>
                  <option value="">{t("filters.all")}</option>
                  <option value="Grande">{t("filters.sizes.large")}</option>
                  <option value="Mediano">{t("filters.sizes.medium")}</option>
                  <option value="Pequeño">{t("filters.sizes.small")}</option>
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>{t("filters.age")}</Form.Label>
                <Form.Select name="ageCategory" value={filtros.ageCategory} onChange={handleChange}>
                  <option value="">{t("filters.all")}</option>
                  <option value="Cachorro">{t("filters.ages.puppy")}</option>
                  <option value="Joven">{t("filters.ages.young")}</option>
                  <option value="Adulto">{t("filters.ages.adult")}</option>
                </Form.Select>
              </Form.Group>

              <Link to="/search-location" className="btn btn-outline-dark w-100 mt-3">
                🔍 {t("locationSearch.goTo")}
              </Link>
            </Form>
          </div>

          {/* Resultados */}
          <div className="col-md-10">
            <div className="row mt-4">
              {currentItems.length === 0 ? (
                <p>{t("filters.noResults")}</p>
              ) : (
                currentItems.map((animal) => (
                  <div key={animal.id} className="col-md-2 mb-4">
                    <div className="h-100 shadow-sm">
                      <Card.Img
                        variant="top"
                        src={animal.images?.[0]}
                        style={{ height: "200px", objectFit: "cover" }}
                      />
                      <Card.Body>
                        <Card.Title>{animal.name}</Card.Title>
                        <Card.Text>
                          <strong>{t("filters.breed")}:</strong> {animal.breed} <br />
                          <strong>{t("filters.size")}:</strong> {animal.size} <br />
                          <strong>{t("filters.age")}:</strong> {getAgeCategory(animal.age)}
                        </Card.Text>
                        <Link 
                          to={`/pet/${animal.id}`}
                          state={{ pet: animal }}
                          className="btn btn-warning w-100"
                        >
                          {t("filters.viewMore")} {animal.name}                       
                        </Link>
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
