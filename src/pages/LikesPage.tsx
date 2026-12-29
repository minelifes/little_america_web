import Box from "@mui/material/Box";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import ToProductButton from "../components/common/ToProductButton";
import ProductCard from "../components/home/ProductCard";
import ProductCardSkeleton from "../components/home/ProductCardSkeleton";
import LikeButton from "../components/likes/LikeButton";
import LikesSwitch from "../components/likes/LikesSwitch";
import { LINE, SOFT } from "../components/wishlists/styles";
import { Empty, WishPage } from "./WishlistsPage";
import { productApi } from "../api/services";
import { useAuth } from "../auth/AuthContext";
import { useLikes } from "../likes/useLikes";
import { ROUTES } from "../routes";
import { useSeo } from "../seo/useSeo";
import { colors } from "../theme/theme";

/** "Обране": everything with a heart. */
export default function LikesPage() {
  const { isLoggedIn, open } = useAuth();
  const likes = useLikes();
  const products = useQuery({
    queryKey: ["products", "liked", [...likes.ids].sort((a, b) => a - b)],
    queryFn: () => productApi.getByIds(likes.ids),
    enabled: !likes.isLoading && likes.ids.length > 0,
    // The rest stays in place when a heart is taken off.
    placeholderData: keepPreviousData,
  });
  useSeo({ title: "Обране", noindex: true });

  const isEmpty = likes.ids.length === 0;
  const isError = likes.isError || (products.isError && !products.data);

  return (
    <WishPage>
      <LikesSwitch />
      <Box component="h1" sx={{ m: 0, mb: "26px", fontSize: { xs: 24, sm: 30 }, fontWeight: 700 }}>
        Обране
        {!isEmpty && !likes.isLoading && (
          <Box component="span" sx={{ fontWeight: 400, color: colors.additionalTextColor }}>
            {` (${likes.ids.length})`}
          </Box>
        )}
      </Box>

      {!isLoggedIn && (
        <Box sx={{ mb: "26px", p: "18px 20px", borderRadius: "20px", backgroundColor: SOFT, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, fontSize: 14, lineHeight: 1.5 }}>
          <Box sx={{ flex: "1 1 260px" }}>Створіть акаунт, і обране автоматично синхронізуватиметься на всіх ваших пристроях.</Box>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
            <ToProductButton text="СТВОРИТИ АКАУНТ" width={190} height={44} icon={() => null} onClick={() => open("register")} />
            <ToProductButton text="УВІЙТИ" width={110} height={44} icon={() => null} outlined onClick={() => open()} />
          </Box>
        </Box>
      )}

      {isError ? (
        <Empty text="Не вдалося завантажити обране.">
          <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} height={44} onClick={() => void (likes.isError ? likes.refetch() : products.refetch())} />
        </Empty>
      ) : isEmpty && !likes.isLoading ? (
        <Empty text="Зберігайте товари, які вам подобаються, щоб швидко знайти їх пізніше.">
          <ToProductButton text="ДО ТОВАРІВ" width={200} height={44} to={ROUTES.products} />
        </Empty>
      ) : (
        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: { xs: "center", sm: "flex-start" }, gap: 2 }}>
          {!products.data
            ? [0, 1, 2, 3].map((i) => <ProductCardSkeleton key={i} />)
            : likes.ids.map((id) => {
                const product = products.data.find((p) => p.id === id);
                if (product) return <ProductCard key={id} product={product} />;
                return products.isPlaceholderData ? null : <Gone key={id} id={id} />;
              })}
        </Box>
      )}
    </WishPage>
  );
}

function Gone({ id }: { id: number }) {
  return (
    <Box sx={{ width: 264, height: 200, position: "relative", boxSizing: "border-box", border: `1px solid ${LINE}`, borderRadius: "14px", p: 3, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 14, color: colors.additionalTextColor }}>
      Цей товар більше не продається
      <LikeButton productId={id} top={8} />
    </Box>
  );
}
