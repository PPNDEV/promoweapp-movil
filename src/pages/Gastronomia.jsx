import { FaUtensils } from "react-icons/fa";
import TourismGridPage from "../components/TourismGridPage";

export default function GastronomiaPage() {
  return (
    <TourismGridPage
      moduleKey="gastronomia"
      detailType="gastronomia"
      title="Gastronomía"
      subtitle="Establecimientos y propuestas gastronómicas publicados en Firebase."
      icon={FaUtensils}
    />
  );
}
