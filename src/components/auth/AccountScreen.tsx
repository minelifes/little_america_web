import Box from "@mui/material/Box";
import { useNavigate } from "react-router-dom";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import AuthDrawerHeader from "./AuthDrawerHeader";
import { BonusBalanceRow } from "../account/BonusBalanceCard";
import ArrowIcon from "../common/ArrowIcon";
import { useAuth } from "../../auth/AuthContext";
import { useBonusesOn } from "../../api/hooks";
import { colors } from "../../theme/theme";
import { ROUTES } from "../../routes";
import { formatPhoneDisplay } from "../../order/phone";

// Matches the reference screenshot's logged-in account screen — replaces
// the previous minimal placeholder now that a real design exists. Shown
// automatically when a logged-in user taps the account icon (see
// AuthContext.open()).
//
// Avatar/name/phone are real (from AuthContext.userDisplay) — email used to
// be shown here but was retired as a display field (phone is the account's
// real identity now, see PhoneLoginDialog). The bonus
// balance is now real too — GET /api/v2/wallet via useBonusBalance (see
// BonusBalanceCard) — previously hardcoded to "0". All three rows navigate to
// their real pages (settings/orders/bonuses).
const ACCENT_PINK = "#E28A9C";
// Matches the error-red used elsewhere in this app (e.g. SettingsForm's
// save-error text) — no dedicated error/danger color exists in theme.ts yet.
const LOGOUT_RED = "#e53935";

export default function AccountScreen() {
  const auth = useAuth();
  const navigate = useNavigate();
  const bonusesOn = useBonusesOn();
  const name = auth.userDisplay?.name?.trim();
  const phone = auth.userDisplay?.phone ?? "";
  const initial = (name?.[0] ?? "?").toUpperCase();

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <AuthDrawerHeader title="АКАУНТ" variant="close" onAction={auth.close} />

      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          px: 3,
          display: "flex",
          flexDirection: "column",
          gap: 3,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              backgroundColor: ACCENT_PINK,
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {initial}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            {name && (
              <Box
                sx={{
                  fontSize: 15,
                  fontWeight: 700,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {name}
              </Box>
            )}
            <Box
              sx={{
                fontSize: 13,
                color: colors.additionalTextColor,
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {phone ? formatPhoneDisplay(phone) : ""}
            </Box>
          </Box>
        </Box>

        {bonusesOn && (
          <BonusBalanceRow
            title="Баланс бонусів"
            onClick={() => {
              auth.close();
              navigate(ROUTES.accountBonuses);
            }}
          />
        )}

        <Box sx={{ display: "flex", flexDirection: "column" }}>
          <AccountMenuRow
            icon={<ManageAccountsOutlinedIcon sx={{ fontSize: 22 }} />}
            label="Налаштування"
            onClick={() => {
              auth.close();
              navigate(ROUTES.accountSettings);
            }}
          />
          <AccountMenuRow
            icon={<Inventory2OutlinedIcon sx={{ fontSize: 22 }} />}
            label="Замовлення"
            onClick={() => {
              auth.close();
              navigate(ROUTES.accountOrders);
            }}
          />
          <AccountMenuRow
            icon={<StorefrontOutlinedIcon sx={{ fontSize: 22 }} />}
            label="Мої покупки"
            onClick={() => {
              auth.close();
              navigate(ROUTES.accountPurchases);
            }}
          />
          <AccountMenuRow
            icon={<ConfirmationNumberOutlinedIcon sx={{ fontSize: 22 }} />}
            label="Мої купони"
            onClick={() => {
              auth.close();
              navigate(ROUTES.accountCoupons);
            }}
          />
          <AccountMenuRow
            icon={<FavoriteBorderIcon sx={{ fontSize: 22 }} />}
            label="Обране"
            onClick={() => {
              auth.close();
              navigate(ROUTES.likes);
            }}
          />
          <AccountMenuRow
            icon={<BookmarkBorderIcon sx={{ fontSize: 22 }} />}
            label="Бажанки"
            onClick={() => {
              auth.close();
              navigate(ROUTES.wishlists);
            }}
          />
          <AccountMenuRow
            icon={<CardGiftcardIcon sx={{ fontSize: 22 }} />}
            label="Мої сертифікати"
            onClick={() => {
              auth.close();
              navigate(ROUTES.accountCertificates);
            }}
          />
          <AccountMenuRow
            icon={<PlaceOutlinedIcon sx={{ fontSize: 22 }} />}
            label="Мої адреси"
            onClick={() => {
              auth.close();
              navigate(ROUTES.accountAddresses);
            }}
          />
          {bonusesOn && (
            <AccountMenuRow
              icon={<WorkspacePremiumOutlinedIcon sx={{ fontSize: 22 }} />}
              label="Бонуси"
              onClick={() => {
                auth.close();
                navigate(ROUTES.accountBonuses);
              }}
            />
          )}
        </Box>
      </Box>

      <Box
        sx={{ flexShrink: 0, p: 3, display: "flex", justifyContent: "center" }}
      >
        <Box
          component="button"
          type="button"
          onClick={auth.logout}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            px: "18px",
            py: "10px",
            borderRadius: "999px",
            border: `1px solid ${LOGOUT_RED}`,
            background: "none",
            cursor: "pointer",
            fontFamily: "inherit",
            fontSize: 14,
            fontWeight: 600,
            color: LOGOUT_RED,
          }}
        >
          Вийти
          <ArrowIcon width={20} color={LOGOUT_RED} />
        </Box>
      </Box>
    </Box>
  );
}

function AccountMenuRow({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        width: "100%",
        py: "16px",
        background: "none",
        border: "none",
        cursor: onClick ? "pointer" : "default",
        fontFamily: "inherit",
        color: colors.mainTextColor,
      }}
    >
      <Box sx={{ display: "flex", color: colors.mainTextColor }}>{icon}</Box>
      <Box component="span" sx={{ fontSize: 14, flex: 1, textAlign: "left" }}>
        {label}
      </Box>
      <ChevronRightIcon sx={{ fontSize: 20, color: "rgba(0,0,0,0.3)" }} />
    </Box>
  );
}
