import Box from "@mui/material/Box";
import LanguageIcon from "@mui/icons-material/Language";
import { Link } from "react-router-dom";
import aboutBg from "../assets/about/about_bg.webp";
import { colors } from "../theme/theme";
import { ROUTES } from "../routes";
import { useSeo } from "../seo/useSeo";
import logo from "../assets/logo.webp";
import instaIcon from "../assets/insta.svg";
import tiktokIcon from "../assets/tiktok.webp";

interface QrOption {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  /** Internal route (client-side navigation) — mutually exclusive with `href`. */
  to?: string;
  /** External URL — opened in the same tab, since this page is a QR landing. */
  href?: string;
}

const iconImg = (src: string, alt: string) => (
  <Box component="img" src={src} alt={alt} sx={{ width: 28, height: 28, objectFit: "contain" }} />
);

const OPTIONS: QrOption[] = [
  {
    title: "Інтернет-магазин",
    subtitle: "Каталог товарів та замовлення онлайн",
    icon: <LanguageIcon sx={{ fontSize: 28 }} />,
    to: ROUTES.home,
  },
  {
    title: "Instagram",
    subtitle: "@little_america_",
    icon: iconImg(instaIcon, "Instagram"),
    href: "https://instagram.com/little_america_",
  },
  {
    title: "Instagram",
    subtitle: "@makeup_queen_ua",
    icon: iconImg(instaIcon, "Instagram"),
    href: "https://instagram.com/makeup_queen_ua",
  },
  {
    title: "TikTok",
    subtitle: "@makeup_queen_ua",
    icon: iconImg(tiktokIcon, "TikTok"),
    href: "https://www.tiktok.com/@makeup_queen_ua",
  },
  {
    title: "TikTok",
    subtitle: "@little_america_",
    icon: iconImg(tiktokIcon, "TikTok"),
    href: "https://www.tiktok.com/@little_america_",
  },
];

const optionSx = {
  display: "flex",
  alignItems: "center",
  gap: 2,
  width: "100%",
  boxSizing: "border-box",
  p: 2,
  borderRadius: "16px",
  border: "1px solid rgba(0,0,0,0.12)",
  backgroundColor: "#ffffff",
  color: colors.mainTextColor,
  textDecoration: "none",
  transition: "background-color 200ms ease-in-out, color 200ms ease-in-out, border-color 200ms ease-in-out",
  "&:hover": { backgroundColor: "#161616", color: "#ffffff", borderColor: "#161616" },
  "&:hover .qr-subtitle": { color: "rgba(255,255,255,0.7)" },
} as const;

// NOT ported from Dart — standalone landing for the printed QR code: lets the
// visitor choose where to go (site or one of the social accounts). Deliberately
// has no Header/Footer so the four choices are the whole screen, and is
// noindex since it's only meant to be reached by scanning the code.
export default function QrPage() {
  useSeo({
    title: "Little America",
    description: "Дякуємо, що обрали Little America! Перейдіть до магазину або наших соцмереж.",
    noindex: true,
  });

  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        // Same background image as the About Us page.
        backgroundImage: `url(${aboutBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        px: 2,
        py: 6,
        boxSizing: "border-box",
      }}
    >
      <Box component="img" src={logo} alt="Little America" sx={{ width: 160, maxWidth: "60%", height: "auto", mb: 4 }} />

      <Box component="h1" sx={{ m: 0, mb: 1, fontSize: 22, fontWeight: 700, textAlign: "center" }}>
        Дякуємо, що обрали Little America!
      </Box>
      <Box sx={{ mb: 4, maxWidth: 360, fontSize: 15, textAlign: "center", color: colors.additionalTextColor }}>
        Заходьте в наш магазин або слідкуйте за новинками, акціями та натхненням у соцмережах — обирайте, де вам зручніше.
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, width: "100%", maxWidth: 420 }}>
        {OPTIONS.map((o) => {
          const content = (
            <>
              <Box sx={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {o.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Box sx={{ fontSize: 16, fontWeight: 700 }}>{o.title}</Box>
                <Box className="qr-subtitle" sx={{ fontSize: 13, color: colors.additionalTextColor }}>
                  {o.subtitle}
                </Box>
              </Box>
            </>
          );
          return o.to ? (
            <Box key={o.title + o.subtitle} component={Link} to={o.to} sx={optionSx}>
              {content}
            </Box>
          ) : (
            <Box key={o.title + o.subtitle} component="a" href={o.href} sx={optionSx}>
              {content}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
