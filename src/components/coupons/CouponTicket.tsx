import "@fontsource/source-serif-4/latin-700.css";
import "@fontsource/source-serif-4/cyrillic-700.css";
import Box from "@mui/material/Box";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import RepeatIcon from "@mui/icons-material/Repeat";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import Barcode from "./Barcode";
import { storageImageUrl } from "../../api/constants";
import { discountText, formatDay } from "../../coupons/coupon";
import bag from "../../assets/coupons/coupon_bag.webp";
import balloons from "../../assets/coupons/coupon_balloons.webp";
import gift from "../../assets/coupons/coupon_gift.webp";
import hearts from "../../assets/coupons/coupon_hearts.webp";
import stars from "../../assets/coupons/coupon_stars.webp";
import type { Coupon, CouponDiscount } from "../../api/types";

const IMAGES = { GIFT: gift, HEARTS: hearts, BALLOONS: balloons, BAG: bag, STARS: stars };
const CRIMSON = "#bb2649";
/** Part of the ticket right of the tear line. */
const STUB = "22%";

/** The big discount, "–10%" or "100 грн" with a smaller currency. */
export function CouponValue({ discount, size }: { discount: CouponDiscount; size: string }) {
  const [value, currency] = discountText(discount).split(" ");
  return (
    <Box
      sx={{
        fontFamily: '"Source Serif 4", serif',
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.1,
        color: CRIMSON,
        whiteSpace: "nowrap",
      }}
    >
      {currency ? value : `–${value}`}
      {currency && (
        <Box component="span" sx={{ fontSize: "0.65em" }}>
          {` ${currency}`}
        </Box>
      )}
    </Box>
  );
}

/** Everything is sized from the ticket's own width (cqw). */
export default function CouponTicket({
  coupon,
  onClick,
  label = "Показати купон",
}: {
  coupon: Coupon;
  onClick?: () => void;
  /** What a click does, for screen readers. */
  label?: string;
}) {
  const used = !!coupon.usedAt;
  const DateIcon = used ? CheckCircleOutlinedIcon : CalendarTodayOutlinedIcon;
  const UsesIcon = coupon.reusable ? RepeatIcon : ConfirmationNumberOutlinedIcon;
  const notches = ["top", "bottom"].map(
    (side) => `radial-gradient(circle 2.3cqw at calc(100% - ${STUB}) ${side}, transparent 98%, #000 100%)`,
  );
  return (
    <Box sx={{ containerType: "inline-size" }}>
      <Box
        component={onClick ? "button" : "div"}
        type={onClick ? "button" : undefined}
        aria-label={onClick ? `${label} ${coupon.code}` : undefined}
        onClick={onClick}
        sx={{
          position: "relative",
          display: "flex",
          width: "100%",
          aspectRatio: "2.95",
          p: 0,
          border: "none",
          borderRadius: "4cqw",
          overflow: "hidden",
          background: "linear-gradient(90deg, #fdeff3, #fadfe7)",
          maskImage: notches.join(", "),
          maskComposite: "intersect",
          color: "#1f1a1c",
          fontFamily: "inherit",
          textAlign: "left",
          cursor: onClick ? "pointer" : "default",
          transition: "filter 200ms ease",
          ...(onClick && { "&:hover": { filter: "brightness(0.98)" } }),
        }}
      >
        <Box sx={{ position: "relative", flex: 1, minWidth: 0, display: "flex", alignItems: "center" }}>
          <Box
            component="img"
            src={coupon.imageUrl ? storageImageUrl(coupon.imageUrl) : IMAGES[coupon.image] ?? gift}
            alt=""
            sx={{
              position: "absolute",
              right: 0,
              top: 0,
              height: "100%",
              aspectRatio: "700 / 650",
              objectFit: "cover",
              ...(coupon.imageUrl && { maskImage: "linear-gradient(90deg, transparent, #000 35%)" }),
            }}
          />
          <Box sx={{ position: "relative", pl: "5.5cqw", width: "50cqw" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: "1.2cqw", fontSize: "2.8cqw", fontWeight: 700, color: CRIMSON }}>
              <UsesIcon sx={{ fontSize: "3.4cqw" }} />
              {coupon.reusable ? "Багаторазовий" : "Одноразовий"}
            </Box>
            <CouponValue discount={coupon} size="10.5cqw" />
            <Box
              sx={{
                mt: "0.4cqw",
                fontSize: "3.3cqw",
                lineHeight: 1.25,
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              }}
            >
              {coupon.description}
            </Box>
            <Box
              sx={{
                mt: "1.8cqw",
                display: "inline-flex",
                alignItems: "center",
                gap: "1.4cqw",
                px: "2cqw",
                py: "1.4cqw",
                borderRadius: "2.4cqw",
                backgroundColor: "rgba(255,255,255,0.6)",
                fontSize: "2.8cqw",
                whiteSpace: "nowrap",
              }}
            >
              <DateIcon sx={{ fontSize: "3.4cqw" }} />
              {used ? `Використано ${formatDay(coupon.usedAt!)}` : `Дійсний до ${formatDay(coupon.expiresAt)}`}
            </Box>
          </Box>
        </Box>

        <Box
          sx={{
            position: "relative",
            width: STUB,
            flexShrink: 0,
            px: "2.4cqw",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            "&::before": {
              content: '""',
              position: "absolute",
              left: 0,
              top: "4cqw",
              bottom: "4cqw",
              borderLeft: "2px dashed #e58aa7",
            },
          }}
        >
          <Box
            sx={{
              height: "11cqw",
              p: "2cqw",
              borderRadius: "2.6cqw",
              backgroundColor: "#ffffff",
              border: "1px solid #f6d5df",
              "& svg": { height: "100% !important" },
            }}
          >
            <Barcode code={coupon.code} height={40} />
          </Box>
          <Box
            sx={{
              mt: "1.6cqw",
              textAlign: "center",
              fontWeight: 700,
              // Codes have up to 20 characters.
              fontSize: `min(3.4cqw, ${24 / coupon.code.length}cqw)`,
            }}
          >
            {coupon.code}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
