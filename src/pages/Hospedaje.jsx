import { FaBed } from "react-icons/fa";
import TourismGridPage from "../components/TourismGridPage";

export default function HospedajePage() {
  return (
    <TourismGridPage
      moduleKey="hospedajes"
      detailType="hospedaje"
      title="Hospedaje"
      subtitle="Alojamientos activos con ubicación, servicios y contacto publicados."
      icon={FaBed}
    />
  );
}
