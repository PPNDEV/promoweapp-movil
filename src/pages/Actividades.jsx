import { FaCompass } from "react-icons/fa";
import TourismGridPage from "../components/TourismGridPage";

export default function ActividadesPage() {
  return (
    <TourismGridPage
      moduleKey="actividades"
      detailType="actividades"
      title="Actividades turísticas"
      subtitle="Experiencias activas publicadas para disfrutar Santa Rosa."
      icon={FaCompass}
    />
  );
}
