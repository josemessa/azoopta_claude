import React, { useEffect, useState } from "react";
import { Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";

const API = "http://localhost:3001";

const fetchJSON = async (url) => {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
  });
  if (!res.ok) throw new Error(`Fetch error: ${url}`);
  return res.json();
};

const formatNum = (n, lang = "es-ES") =>
  typeof n === "number" ? n.toLocaleString(lang) : "0";

const SummaryStats = () => {
  const { t, i18n } = useTranslation();
  const [stats, setStats] = useState({
    adopted: 0,
    newThisWeek: 0,
    waiting: 0,
    shelters: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;

    (async () => {
      try {
        // 1) Intentar endpoint resumido del backend (recomendado)
        // Estructura esperada: { adopted, newThisWeek, waiting, shelters }
        const s = await fetchJSON(`${API}/stats/summary`);
        if (!cancel) {
          setStats({
            adopted: Number(s.adopted || 0),
            newThisWeek: Number(s.newThisWeek || 0),
            waiting: Number(s.waiting || 0),
            shelters: Number(s.shelters || 0),
          });
        }
      } catch {
        // 2) Fallback: calcular en el cliente
        try {
          const [animalsRes, sheltersRes] = await Promise.all([
            fetchJSON(`${API}/animals`), // array o {data:[]}
            // Ajusta este endpoint a tu API real de refugios/entidades
            // Si no lo tienes, devolverá error y shelters quedará en 0
            fetchJSON(`${API}/entities?shelter=true`),
          ]);

          const animals = Array.isArray(animalsRes)
            ? animalsRes
            : animalsRes?.data || [];

          const now = new Date();
          const oneWeekAgo = new Date(now);
          oneWeekAgo.setDate(now.getDate() - 7);

          const adopted = animals.filter((a) => a.available === false).length;
          const waiting = animals.filter((a) => a.available !== false).length;
          const newThisWeek = animals.filter((a) => {
            const created =
              a.createdAt ? new Date(a.createdAt) : new Date(a._id?.toString().substring(0, 8) * 1000); // por si no viene createdAt
            return !isNaN(created) && created >= oneWeekAgo;
          }).length;

          const shelters = Array.isArray(sheltersRes)
            ? sheltersRes.length
            : sheltersRes?.data?.length || 0;

          if (!cancel) setStats({ adopted, newThisWeek, waiting, shelters });
        } catch {
          // si también falla el fallback, dejamos todo en 0
          if (!cancel) setStats({ adopted: 0, newThisWeek: 0, waiting: 0, shelters: 0 });
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    })();

    return () => {
      cancel = true;
    };
  }, []);

  return (
    <div className="w-100 bg-light py-2 px-3 rounded-3 mb-3 shadow-sm">
      <div className="row g-2">
        {/* Adopted */}
        <div className="col-md-3 col-6">
          <div className="bg-white border rounded-3 p-2 text-center h-100 d-flex gap-2 justify-content-center align-items-center">
            <h4 className="text-primary mb-0">
              {loading ? <Spinner size="sm" /> : formatNum(stats.adopted, i18n.language)}
            </h4>
            <p className="mb-0">{t("stats.adopted.label")}</p>
          </div>
        </div>

        {/* New this week */}
        <div className="col-md-3 col-6">
          <div className="bg-white border rounded-3 p-2 text-center h-100 d-flex gap-2 justify-content-center align-items-center">
            <h4 className="text-success mb-0">
              {loading ? <Spinner size="sm" /> : formatNum(stats.newThisWeek, i18n.language)}
            </h4>
            <p className="mb-0">{t("stats.new.label")}</p>
          </div>
        </div>

        {/* Waiting for a family */}
        <div className="col-md-3 col-6">
          <div className="bg-white border rounded-3 p-2 text-center h-100 d-flex gap-2 justify-content-center align-items-center">
            <h4 className="text-warning mb-0">
              {loading ? <Spinner size="sm" /> : formatNum(stats.waiting, i18n.language)}
            </h4>
            <p className="mb-0">{t("stats.waiting.label")}</p>
          </div>
        </div>

        {/* Registered shelters */}
        <div className="col-md-3 col-6">
          <div className="bg-white border rounded-3 p-2 text-center h-100 d-flex gap-2 justify-content-center align-items-center">
            <h4 className="text-info mb-0">
              {loading ? <Spinner size="sm" /> : formatNum(stats.shelters, i18n.language)}
            </h4>
            <p className="mb-0">{t("stats.shelters.label")}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SummaryStats;
