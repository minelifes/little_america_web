import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import { useNavigate } from "react-router-dom";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import ArrowIcon from "../common/ArrowIcon";
import { useAuth } from "../../auth/AuthContext";
import { useBonusesOn } from "../../api/hooks";
import { colors } from "../../theme/theme";
import { ROUTES } from "../../routes";

export type AccountSection = "settings" | "orders" | "purchases" | "coupons" | "certificates" | "addresses" | "bonuses";

// Matches the error-red used elsewhere in this app (e.g. SettingsForm's
// save-error text) — no dedicated error/danger color exists in theme.ts yet.
const LOGOUT_RED = "#e53935";

interface AccountSidebarProps {
  active: AccountSection;
}

// NOT ported from Dart — left-nav for the logged-in account pages, matching
// the reference screenshot. Same icon set as AccountScreen's drawer menu.
export default function AccountSidebar({ active }: AccountSidebarProps) {
  const auth = useAuth();
  const navigate = useNavigate();
  const bonusesOn = useBonusesOn();

  return (
    <Box sx={{ width: 280, flexShrink: 0, display: "flex", flexDirection: "column" }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: "2px" }}>
        <SidebarRow
          icon={<ManageAccountsOutlinedIcon sx={{ fontSize: 20 }} />}
          label="Налаштування"
          isActive={active === "settings"}
          onClick={active === "settings" ? undefined : () => navigate(ROUTES.accountSettings)}
        />
        <SidebarRow
          icon={<Inventory2OutlinedIcon sx={{ fontSize: 20 }} />}
          label="Замовлення"
          isActive={active === "orders"}
          onClick={active === "orders" ? undefined : () => navigate(ROUTES.accountOrders)}
        />
        <SidebarRow
          icon={<StorefrontOutlinedIcon sx={{ fontSize: 20 }} />}
          label="Мої покупки"
          isActive={active === "purchases"}
          onClick={active === "purchases" ? undefined : () => navigate(ROUTES.accountPurchases)}
        />
        <SidebarRow
          icon={<ConfirmationNumberOutlinedIcon sx={{ fontSize: 20 }} />}
          label="Мої купони"
          isActive={active === "coupons"}
          onClick={active === "coupons" ? undefined : () => navigate(ROUTES.accountCoupons)}
        />
        <SidebarRow
          icon={<CardGiftcardIcon sx={{ fontSize: 20 }} />}
          label="Мої сертифікати"
          isActive={active === "certificates"}
          onClick={active === "certificates" ? undefined : () => navigate(ROUTES.accountCertificates)}
        />
        <SidebarRow
          icon={<PlaceOutlinedIcon sx={{ fontSize: 20 }} />}
          label="Мої адреси"
          isActive={active === "addresses"}
          onClick={active === "addresses" ? undefined : () => navigate(ROUTES.accountAddresses)}
        />
        {bonusesOn && (
          <SidebarRow
            icon={<WorkspacePremiumOutlinedIcon sx={{ fontSize: 20 }} />}
            label="Бонуси"
            isActive={active === "bonuses"}
            onClick={active === "bonuses" ? undefined : () => navigate(ROUTES.accountBonuses)}
          />
        )}
      </Box>

      <Box sx={{ mt: "auto", pt: 6 }}>
        <Box
          component="button"
          type="button"
          onClick={auth.logout}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            minWidth:"150px",
            px: "18px",
            py: "10px",
            borderRadius: "12px",
            border: `1px solid ${LOGOUT_RED}`,
            background: "none",
            cursor: "pointer",
            fontFamily: "inherit",
            fontSize: 14,
            fontWeight: 600,
            color: LOGOUT_RED,
            transition: "background-color 200ms ease",
            "&:hover": {
              backgroundColor: "rgba(229,57,53,0.08)",
            },
          }}
        >
          <ArrowIcon width={20} rotate color={LOGOUT_RED} />
          Вийти
        </Box>
      </Box>
    </Box>
  );
}

function SidebarRow({
  icon,
  label,
  isActive,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  isActive: boolean;
  onClick?: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        width: "100%",
        py: "14px",
        px: "12px",
        mx: "-12px",
        borderRadius: "10px",
        background: "none",
        backgroundColor: isActive ? colors.mainTextColor : "transparent",
        border: "none",
        cursor: onClick ? "pointer" : "default",
        fontFamily: "inherit",
        color: isActive ? "#ffffff" : colors.additionalTextColor,
        transition: "background-color 200ms ease, color 200ms ease",
        ...(onClick && {
          "&:hover": {
            backgroundColor: "rgba(0,0,0,0.08)",
            color: colors.mainTextColor,
          },
        }),
      }}
    >
      {icon}
      <Box component="span" sx={{ fontSize: 14 }}>
        {label}
      </Box>
      {isActive && (
        <Box
          sx={{
            position: "absolute",
            right: -16,
            top: "18%",
            bottom: "18%",
            width: "1px",
            backgroundColor: "rgba(0,0,0,0.15)",
          }}
        />
      )}
    </Box>
  );
}
