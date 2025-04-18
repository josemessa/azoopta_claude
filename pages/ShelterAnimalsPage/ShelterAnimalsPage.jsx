import React, { useState } from "react";
import { Form, Card, Button, Pagination } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { useParams, Link } from "react-router-dom";
import { mockPets } from "../../src/mocks/animales-mock";
import SummaryStats from "../../components/SummaryStats/SummaryStatsComponent";
import { Modal, Carousel } from "react-bootstrap";
import { FaRegImage } from "react-icons/fa";

const ShelterAnimalsPage = () => {
  const { name } = useParams(); // nombre de la asociación
  const { t } = useTranslation();
  const [showModal, setShowModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedPet, setSelectedPet] = useState(null);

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

  const animalesDeAsociacion = mockPets.filter((a) => a.shelter.name === name);

  const animalesFiltrados = animalesDeAsociacion.filter((animal) => {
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
              {/* mismos filtros que LandingHome */}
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

              <Link to="/" className="btn btn-outline-dark w-100 mt-3">
                ⬅️ {t("back.home")}
              </Link>
            </Form>
          </div>

          {/* Resultados */}
          <div className="col-md-10">
            <h4 className="mt-3">{decodeURIComponent(name)}</h4>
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
                        style={{ height: "200px", objectFit: "cover", cursor: "pointer" }}
                        onClick={() => {
                          setSelectedPet(animal);
                          setCurrentImageIndex(0);
                          setShowModal(true);
                        }}
                      />
                      <Card.Body>
                        <Card.Title>{animal.name}</Card.Title>
                        <Card.Text>
                          <strong>{t("filters.breed")}:</strong> {animal.breed} <br />
                          <strong>{t("filters.size")}:</strong> {animal.size} <br />
                          <strong>{t("filters.age")}:</strong> {getAgeCategory(animal.age)}
                        </Card.Text>
                        <div className="d-flex gap-2 mt-2">
                          <Button onClick={() => {
                            setSelectedPet(animal);
                            setCurrentImageIndex(0);
                            setShowModal(true);
                          }}>
                            <FaRegImage size={20} />
                          </Button>

                          <Link 
                            to={`/pet/${animal.id}`}
                            state={{ pet: animal }}
                            className="btn btn-warning w-100"
                          >
                            {t("filters.viewMore")} {animal.name}
                          </Link>
                        </div>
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

      {/* Modal de imágenes */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{selectedPet?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel interval={3000} indicators={true} defaultActiveIndex={currentImageIndex}>
            {selectedPet?.images?.map((url, index) => (
              <Carousel.Item key={index}>
                <img
                  src={url}
                  className="d-block w-100"
                  style={{ height: "500px", objectFit: "cover" }}
                  alt={`Imagen ${index + 1}`}
                />
              </Carousel.Item>
            ))}
          </Carousel>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default ShelterAnimalsPage;
