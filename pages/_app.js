import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import PageviewBeacon from "../components/PageviewBeacon";
import "../styles/globals.css";
import "../styles/enterprise.css";

export default function App({ Component, pageProps }) {
  return (
    <>
      {/* Fires a pageview to /api/px on load and on client-side route changes.
          Measurement only: renders nothing, sets no cookies, never throws. */}
      <PageviewBeacon />
      <SiteHeader />
      <Component {...pageProps} />
      <SiteFooter />
    </>
  );
}
