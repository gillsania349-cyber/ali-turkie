import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import RetailHomePage from '@/components/retail/RetailHomePage';
import './home.css';

export default function RetailHome() {
  return (
    <>
      <RetailNavbar />
      <RetailHomePage />
        <RetailFooter />
    </>
  );
}
