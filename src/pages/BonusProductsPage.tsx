import { useState } from "react";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import { Link, Navigate } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import GradientLine from "../components/common/GradientLine";
import NetworkImage from "../components/common/NetworkImage";
import NumericStepper from "../components/common/NumericStepper";
import PackageIcon from "../components/common/PackageIcon";
import ToProductButton from "../components/common/ToProductButton";
import { BonusBalanceRow } from "../components/account/BonusBalanceCard";
import BonusPill from "../components/account/BonusPill";
import { useAuth } from "../auth/AuthContext";
import useBonusCart from "../bonuses/useBonusCart";
import { bonusWord, dayText } from "../bonuses/bonuses";
import { useBonusInfo, useBonusProducts } from "../api/hooks";
import { storageImageUrl } from "../api/constants";
import { apiErrorText } from "../api/errors";
import { useCart } from "../cart/CartContext";
import { useSeo } from "../seo/useSeo";
import { colors } from "../theme/theme";
import { ROUTES } from "../routes";
import type { BonusProduct } from "../api/types";

const SORTS = [
  { label: "Спочатку дешевші", compare: (a: BonusProduct, b: BonusProduct) => a.price - b.price },
  { label: "Спочатку дорожчі", compare: (a: BonusProduct, b: BonusProduct) => b.price - a.price },
];

/** What clients can take for bonuses. Guests see it too, but have to sign in to take something. */
export default function BonusProductsPage() {
  const info = useBonusInfo();
  const { data: products, isLoading, error, refetch } = useBonusProducts();
  const { left, balance } = useBonusCart();
  const { isLoggedIn, open } = useAuth();
  const [sort, setSort] = useState(SORTS[0]);

  useSeo({ title: "Товари за бонуси", description: "Товари, які можна отримати за бонуси Little America." });

  if (info && !info.enabled) return <Navigate to={ROUTES.home} replace />;

  return (
    <Box sx={{ width: "100%", overflowX: "hidden" }}>
      <Header />
      <Box component="main" sx={{ px: { xs: 2, md: 4 }, maxWidth: 1200, mx: "auto", minHeight: 500 }}>
        <Box sx={{ height: { xs: 100, sm: 140 } }} />
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
          <Box component="h1" sx={{ m: 0, fontSize: 22, fontWeight: 700 }}>
            Товари за бонуси
          </Box>
          {isLoggedIn ? (
            left !== undefined && (
              <Box sx={{ width: { xs: "100%", sm: 360 } }}>
                <BonusBalanceRow title={left === balance ? "Ваш баланс" : "Залишок з урахуванням кошика"} points={left} />
              </Box>
            )
          ) : (
            <ToProductButton text="УВІЙТИ В АКАУНТ" width={220} onClick={() => open()} />
          )}
        </Box>
        <GradientLine padding="16px 0 24px 0" />

        <Box role="radiogroup" aria-label="Сортування" sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 4 }}>
          {SORTS.map((option) => {
            const active = option === sort;
            return (
              <Box
                key={option.label}
                component="button"
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSort(option)}
                sx={{
                  fontFamily: "inherit",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 700,
                  px: "16px",
                  py: "8px",
                  borderRadius: "20px",
                  border: `1px solid ${active ? colors.mainTextColor : "rgba(0,0,0,0.15)"}`,
                  backgroundColor: active ? colors.mainTextColor : "transparent",
                  color: active ? "#ffffff" : colors.mainTextColor,
                }}
              >
                {option.label}
              </Box>
            );
          })}
        </Box>

        {error && !products && (
          <Box>
            <Box sx={{ mb: 2, fontSize: 14 }}>{apiErrorText(error, "Не вдалося завантажити товари.")}</Box>
            <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} onClick={() => refetch()} />
          </Box>
        )}
        {products?.length === 0 && (
          <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>Зараз немає товарів за бонуси.</Box>
        )}

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(240px, 100%), 1fr))", gap: 4 }}>
          {(isLoading || !info) && [0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={380} />)}
          {products && [...products].sort(sort.compare).map((product) => <BonusCard key={product.id} product={product} />)}
        </Box>
        <Box sx={{ height: 60 }} />
      </Box>
      <Footer />
    </Box>
  );
}

function BonusCard({ product }: { product: BonusProduct }) {
  const cart = useCart();
  const { isLoggedIn, open } = useAuth();
  const { items, left, takenOf, maxCount } = useBonusCart();
  const [smellId, setSmellId] = useState(product.smells[0]?.id);
  const smell = product.smells.find((s) => s.id === smellId);
  const item = items.find((i) => i.productId === product.productId && i.smell?.id === smell?.id);
  const isTakenOut = takenOf(product.productId) >= product.available;
  const missing = left === undefined ? 0 : product.price - left;
  const isGrey = !item && isLoggedIn && (isTakenOut || missing > 0);

  const add = () =>
    cart.addItem({
      productId: product.productId,
      smell,
      productTitle: product.title,
      productPrice: product.uahPrice,
      productImage: storageImageUrl(product.image),
      count: 1,
      discount: 0,
      bonusPrice: product.price,
    });

  return (
    <Box data-grey={isGrey || undefined} sx={{ display: "flex", flexDirection: "column" }}>
      <Box sx={{ flex: 1, opacity: isGrey ? 0.45 : 1, filter: isGrey ? "grayscale(1)" : "none" }}>
        <Box component={Link} to={`${ROUTES.product}${product.productId}`} sx={{ color: "inherit", textDecoration: "none" }}>
          <Box sx={{ height: 200 }}>
            <NetworkImage src={storageImageUrl(product.image)} alt={product.title} />
          </Box>
          <Box sx={{ mt: 2, fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>{product.title}</Box>
        </Box>
        <Box sx={{ mt: "4px", fontSize: 13, color: colors.additionalTextColor }}>{product.subTitle}</Box>
        {product.bestBefore && (
          <Box sx={{ mt: 1, fontSize: 13, fontWeight: product.isExpired ? 700 : 400, color: product.isExpired ? "#e53935" : undefined }}>
            {product.isExpired ? "Прострочений, був придатний до " : "Придатний до "}
            {dayText(product.bestBefore)}
          </Box>
        )}
        <Box sx={{ my: 2, display: "flex", alignItems: "center", gap: 1.5 }}>
          <BonusPill points={product.price} />
          <Box component="span" sx={{ fontSize: 13, color: colors.additionalTextColor }}>
            замість {product.uahPrice.toFixed(2)} ₴
          </Box>
        </Box>
      </Box>

      {product.smells.length > 0 && (
        <Select
          value={smellId}
          onChange={(e) => setSmellId(Number(e.target.value))}
          size="small"
          inputProps={{ "aria-label": "Розмір, колір або смак" }}
          sx={{ mb: 1.5, fontSize: 13 }}
        >
          {product.smells.map((s) => (
            <MenuItem key={s.id} value={s.id} sx={{ fontSize: 13 }}>
              {s.title}
            </MenuItem>
          ))}
        </Select>
      )}

      {!isLoggedIn ? (
        <ToProductButton text="УВІЙТИ" width="100%" onClick={() => open()} />
      ) : item ? (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <NumericStepper
            value={item.count}
            minValue={0}
            maxValue={maxCount(item)}
            onChange={(count) => (count === 0 ? cart.removeItem(item) : cart.changeCount(item, count))}
          />
          <Box component="span" sx={{ fontSize: 13, fontWeight: 700 }}>
            У кошику
          </Box>
        </Box>
      ) : (
        <ToProductButton
          text={isTakenOut ? "БІЛЬШЕ НЕМАЄ" : missing > 0 ? `НЕ ВИСТАЧАЄ ${missing} ${bonusWord(missing).toUpperCase()}` : "В КОШИК"}
          width="100%"
          disabled={isGrey || left === undefined}
          onClick={add}
          icon={isGrey ? () => null : (color) => <PackageIcon color={color} width={16} />}
        />
      )}
    </Box>
  );
}
