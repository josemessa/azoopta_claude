import React from "react";
import { useTranslation } from "react-i18next";

const SummaryStats = () => {
  const { t } = useTranslation();

  return (
    <div className="w-100 bg-light py-4 px-3 rounded-3 mb-4 shadow-sm">   
      <div className="row">
        <div className="col-md-3 col-6 mb-3">
          <div className="bg-white border rounded-3 p-3 text-center h-100">
            <h4 className="text-primary">{t("stats.adopted.value")}</h4>
            <p className="mb-0">{t("stats.adopted.label")}</p>
          </div>
        </div>
        <div className="col-md-3 col-6 mb-3">
          <div className="bg-white border rounded-3 p-3 text-center h-100">
            <h4 className="text-success">{t("stats.new.value")}</h4>
            <p className="mb-0">{t("stats.new.label")}</p>
          </div>
        </div>
        <div className="col-md-3 col-6 mb-3">
          <div className="bg-white border rounded-3 p-3 text-center h-100">
            <h4 className="text-warning">{t("stats.waiting.value")}</h4>
            <p className="mb-0">{t("stats.waiting.label")}</p>
          </div>
        </div>
        <div className="col-md-3 col-6 mb-3">
          <div className="bg-white border rounded-3 p-3 text-center h-100">
            <h4 className="text-info">{t("stats.shelters.value")}</h4>
            <p className="mb-0">{t("stats.shelters.label")}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SummaryStats;
