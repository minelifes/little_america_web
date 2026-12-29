import { useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import ToProductButton from "../components/common/ToProductButton";
import LikesSwitch from "../components/likes/LikesSwitch";
import WishlistEditorDialog from "../components/wishlists/WishlistEditorDialog";
import { BellIcon, PlusIcon } from "../components/wishlists/icons";
import { ListIcon, WishPicture } from "../components/wishlists/parts";
import { DARK_PINK, LINE, SOFT } from "../components/wishlists/styles";
import { useAuth } from "../auth/AuthContext";
import { useWishlists } from "../api/hooks";
import type { Wishlist } from "../api/types";
import { countdown, wishCount } from "../wishlists/wishlists";
import { ROUTES } from "../routes";
import { useSeo } from "../seo/useSeo";
import { colors } from "../theme/theme";

/** "Мої бажанки" and the lists of friends. */
export default function WishlistsPage() {
  const { isLoggedIn, open } = useAuth();
  const { data, isLoading, isError, refetch } = useWishlists();
  const [isCreating, setIsCreating] = useState(false);
  const navigate = useNavigate();
  useSeo({ title: "Бажанки", noindex: true });

  return (
    <WishPage>
      <LikesSwitch />
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "space-between", alignItems: "center", mb: "26px" }}>
        <Box component="h1" sx={{ m: 0, fontSize: { xs: 24, sm: 30 }, fontWeight: 700 }}>
          Мої бажанки
        </Box>
        {isLoggedIn && <ToProductButton text="СТВОРИТИ НОВИЙ" width={210} height={44} icon={(color) => <PlusIcon size={19} color={color} />} disabled={!data} onClick={() => setIsCreating(true)} />}
      </Box>

      {!isLoggedIn && (
        <Empty text="Складайте списки бажаних подарунків і діліться ними з друзями. Щоб почати, увійдіть в акаунт.">
          <ToProductButton text="УВІЙТИ В АКАУНТ" width={220} height={44} onClick={() => open()} />
        </Empty>
      )}
      {isLoading && (
        <Box sx={grid}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={166} sx={{ borderRadius: "20px" }} />
          ))}
        </Box>
      )}
      {isError && !data && (
        <Empty text="Не вдалося завантажити списки.">
          <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} height={44} onClick={() => void refetch()} />
        </Empty>
      )}
      {data?.mine.length === 0 && <Empty text="Тут ще порожньо. Створіть список і додавайте в нього товари кнопкою із закладкою." />}
      <Box sx={grid}>
        {data?.mine.map((list) => (
          <ListCard key={list.id} list={list} to={`${ROUTES.wishlists}/${list.id}`} about={`${wishCount(list.items.length)} · ${list.shareId ? "за посиланням" : "бачите лише ви"}`} />
        ))}
      </Box>

      {data && data.friends.length > 0 && (
        <>
          <Box component="h2" sx={{ mt: "44px", mb: "20px", fontSize: { xs: 20, sm: 24 }, fontWeight: 700 }}>
            Списки друзів
          </Box>
          <Box sx={grid}>
            {data.friends.map((list) => (
              <ListCard key={list.id} list={list} to={`${ROUTES.wishlist}${list.shareId}`} about={[list.owner, wishCount(list.items.length)].filter(Boolean).join(" · ")} isFriend />
            ))}
          </Box>
        </>
      )}
      {isCreating && (
        <WishlistEditorDialog
          onClose={() => setIsCreating(false)}
          onSaved={(lists) => {
            const created = lists.mine.find((l) => !data?.mine.some((old) => old.id === l.id));
            setIsCreating(false);
            if (created) navigate(`${ROUTES.wishlists}/${created.id}`);
          }}
        />
      )}
    </WishPage>
  );
}

const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(320px, 100%), 1fr))", gap: "20px" } as const;

export function WishPage({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ width: "100%", overflowX: "hidden" }}>
      <Header />
      <Box component="main" sx={{ px: { xs: 2, md: 3 }, maxWidth: 1104, mx: "auto", minHeight: 560, boxSizing: "border-box" }}>
        <Box sx={{ height: { xs: 110, sm: 160 } }} />
        {children}
        <Box sx={{ height: 64 }} />
      </Box>
      <Footer />
    </Box>
  );
}

export function Empty({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <Box sx={{ py: 5, display: "flex", flexDirection: "column", alignItems: "center", gap: 2.5, textAlign: "center" }}>
      <Box sx={{ maxWidth: 440, fontSize: 15, lineHeight: 1.5, color: colors.additionalTextColor }}>{text}</Box>
      {children}
    </Box>
  );
}

function ListCard({ list, about, to, isFriend = false }: { list: Wishlist; about: string; to: string; isFriend?: boolean }) {
  const left = list.eventDate && countdown(list.eventDate);
  return (
    <Box
      component={Link}
      to={to}
      sx={{ border: `1px solid ${LINE}`, borderRadius: "20px", p: "20px", display: "flex", flexDirection: "column", gap: "18px", color: "inherit", textDecoration: "none", "&:hover": { backgroundColor: "#FCFAFB" } }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: "14px" }}>
        <ListIcon icon={list.icon} size={56} />
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ fontSize: 18, fontWeight: 700, overflowWrap: "anywhere" }}>{list.title}</Box>
          <Box sx={{ mt: "3px", fontSize: 13, color: colors.additionalTextColor }}>{about}</Box>
        </Box>
      </Box>
      <Box sx={{ minHeight: 52, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
        <Box sx={{ display: "flex", gap: 1 }}>
          {list.items.slice(0, 3).map((wish) => (
            <Box key={wish.id} sx={{ width: 52, height: 52, borderRadius: "12px", border: `1px solid ${LINE}`, overflow: "hidden", boxSizing: "border-box" }}>
              <WishPicture wish={wish} />
            </Box>
          ))}
        </Box>
        {left && (
          <Box
            sx={{
              display: "inline-flex", alignItems: "center", gap: "5px", px: "10px", py: "5px", borderRadius: "20px", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap",
              backgroundColor: isFriend ? "#F3F1F2" : SOFT, color: isFriend ? "#161616" : DARK_PINK,
            }}
          >
            {isFriend && <BellIcon size={14} />}
            {left}
          </Box>
        )}
      </Box>
    </Box>
  );
}
