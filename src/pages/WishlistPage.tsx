import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import FlatTextField from "../components/common/FlatTextField";
import ToProductButton from "../components/common/ToProductButton";
import ShareWishlistDialog from "../components/wishlists/ShareWishlistDialog";
import WishCard, { wishGrid } from "../components/wishlists/WishCard";
import WishlistEditorDialog from "../components/wishlists/WishlistEditorDialog";
import { CheckIcon, EditIcon, EyeOffIcon, MoreIcon, PlusIcon, ShareIcon } from "../components/wishlists/icons";
import { ErrorText, ListIcon, SquareButton, TextButton, WishDialog } from "../components/wishlists/parts";
import { DARK_PINK, GREEN, PINK, SOFT } from "../components/wishlists/styles";
import { useAuth } from "../auth/AuthContext";
import { apiErrorText } from "../api/errors";
import { useWishlistChange, useWishlists } from "../api/hooks";
import { wishlistApi } from "../api/services";
import type { Wish, Wishlist, Wishlists } from "../api/types";
import { parseSum, PRESET_SUMS } from "../certificates/certificate";
import { daysLeft, eventText, isOwnList, rememberOwnList } from "../wishlists/wishlists";
import { ROUTES } from "../routes";
import { useSeo } from "../seo/useSeo";
import { colors } from "../theme/theme";
import { Empty, WishPage } from "./WishlistsPage";

/** One list of its owner. What friends picked is hidden until the owner asks, and again on the next visit. */
export default function WishlistPage() {
  const { id = "" } = useParams();
  const { isLoggedIn, open } = useAuth();
  const isOwner = (useLocation().state as { isOwner?: boolean } | null)?.isOwner === true;
  const { data, isLoading, isError, refetch } = useWishlists();
  const [seen, setSeen] = useState<string>();
  const [isChecked, setIsChecked] = useState(false);
  const list = data?.mine.find((l) => l.id === id);
  useSeo({ title: list?.title ?? "Бажанки", noindex: true });

  if (list && seen !== list.id) setSeen(list.id);
  const isMissing = data !== undefined && !list;
  useEffect(() => {
    if (seen) rememberOwnList(seen);
  }, [seen]);
  useEffect(() => {
    // Made a moment ago on another device.
    if (isOwner && isMissing) void refetch().finally(() => setIsChecked(true));
  }, [isOwner, isMissing, refetch]);

  // Whoever isn't the owner sees what a shared link shows.
  const guestPage = `${ROUTES.wishlist}${id}`;
  if (!isLoggedIn) {
    if (!isOwnList(id)) return <Navigate to={guestPage} replace />;
    return (
      <WishPage>
        <Empty text="Це ваш список? Увійдіть, щоб не побачити випадково, що обрали друзі.">
          <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1 }}>
            <ToProductButton text="УВІЙТИ" width={160} height={44} icon={() => null} onClick={() => open()} />
            <ToProductButton text="ВІДКРИТИ ЯК ГІСТЬ" outlined width={220} height={44} icon={() => null} to={guestPage} />
          </Box>
        </Empty>
      </WishPage>
    );
  }
  // Just deleted.
  if (isMissing && (seen === id || isChecked)) return <Navigate to={ROUTES.wishlists} replace />;
  if (isMissing && !isOwner) return <Navigate to={guestPage} replace />;
  return (
    <WishPage>
      {(isLoading || isMissing) && <Skeleton variant="rounded" height={80} />}
      {isError && !list && <Empty text="Не вдалося завантажити список. Оновіть сторінку." />}
      {list && <Content key={list.id} list={list} />}
    </WishPage>
  );
}

type Marks = Map<number, string | undefined>;

function Content({ list }: { list: Wishlist }) {
  const navigate = useNavigate();
  const change = useWishlistChange();
  const [dialog, setDialog] = useState<"edit" | "share" | "reveal" | "certificate" | null>(null);
  const [marks, setMarks] = useState<Marks | null>(null);
  const [menu, setMenu] = useState<{ wish: Wish; anchor: HTMLElement } | null>(null);
  const [noting, setNoting] = useState<Wish | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isOver = list.eventDate !== undefined && daysLeft(list.eventDate) < 0;

  const run = async (action: () => Promise<Wishlists>) => {
    setError(null);
    try {
      await change.mutateAsync(action);
      return true;
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося зберегти. Спробуйте ще раз."));
      return false;
    }
  };
  const reveal = async () => {
    setDialog(null);
    setError(null);
    try {
      setMarks(new Map((await wishlistApi.marks(list.id)).map((m) => [m.itemId, m.name])));
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося завантажити позначки. Спробуйте ще раз."));
    }
  };
  const closing = (action: (wish: Wish) => void) => () => {
    if (menu) action(menu.wish);
    setMenu(null);
  };

  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "18px", mb: 3 }}>
        <ListIcon icon={list.icon} size={80} />
        <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
          <Box component="h1" sx={{ m: 0, fontSize: { xs: 24, sm: 30 }, fontWeight: 700, lineHeight: 1.2, overflowWrap: "anywhere" }}>
            {list.title}
          </Box>
          {list.eventDate && <Box sx={{ mt: "6px", fontSize: 15, color: colors.additionalTextColor }}>{eventText(list.eventDate, true)}</Box>}
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          <ToProductButton text="ЗМІНИТИ" outlined width={140} height={44} icon={(color) => <EditIcon size={18} color={color} />} onClick={() => setDialog("edit")} />
          <ToProductButton text="ПОДІЛИТИСЯ" width={170} height={44} icon={(color) => <ShareIcon size={19} color={color} />} onClick={() => setDialog("share")} />
        </Box>
      </Box>

      {list.shareId && list.marksOn && (
        <Box sx={{ backgroundColor: SOFT, borderRadius: "16px", p: "14px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px", mb: "30px" }}>
          <EyeOffIcon size={26} color={PINK} />
          <Box sx={{ flex: "1 1 220px" }}>
            <Box sx={{ fontSize: 15, fontWeight: 700 }}>{marks ? "Позначки показані" : isOver ? "Свято вже минуло" : "Подарунки — сюрприз"}</Box>
            <Box sx={{ mt: "2px", fontSize: 13, color: "#55555A" }}>
              {marks ? "Сховаємо, коли вийдете" : isOver ? "Можна подивитися, хто що подарував" : "Позначки друзів приховані від вас"}
            </Box>
          </Box>
          <TextButton sx={{ backgroundColor: "#ffffff", color: DARK_PINK }} onClick={() => (marks ? setMarks(null) : isOver ? void reveal() : setDialog("reveal"))}>
            {marks ? "Сховати" : "Показати, що обрали"}
          </TextButton>
        </Box>
      )}
      <Box sx={{ mb: error ? 2 : 0 }}>
        <ErrorText>{error}</ErrorText>
      </Box>

      {list.items.length === 0 && <Empty text="У списку ще нічого немає. Додавайте товари кнопкою із закладкою на картці або сторінці товару." />}
      <Box sx={wishGrid}>
        {list.items.map((wish) => (
          <WishCard key={wish.id} wish={wish}>
            {marks?.has(wish.id) && (
              <Box sx={{ display: "flex", alignItems: "center", gap: "6px", fontSize: 13, fontWeight: 700, color: GREEN }}>
                <CheckIcon size={16} />
                Обрано{isOver && marks.get(wish.id) ? ` · ${marks.get(wish.id)}` : ""}
              </Box>
            )}
            <Box sx={{ display: "flex", gap: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                {wish.certificateSum !== undefined ? (
                  <ToProductButton width="100%" height={44} text="ПРО СЕРТИФІКАТ" to={ROUTES.certificates} icon={() => null} />
                ) : (
                  <ToProductButton width="100%" height={44} to={`${ROUTES.product}${wish.productId}`} disabled={!wish.product?.available} icon={() => null} />
                )}
              </Box>
              <SquareButton label="Ще" onClick={(e) => setMenu({ wish, anchor: e.currentTarget })}>
                <MoreIcon size={22} />
              </SquareButton>
            </Box>
          </WishCard>
        ))}
      </Box>
      <Box sx={{ mt: 4, display: "flex", justifyContent: "center" }}>
        <TextButton onClick={() => setDialog("certificate")}>
          <PlusIcon size={19} />
          Додати подарунковий сертифікат
        </TextButton>
      </Box>

      <Menu open={menu !== null} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
        <MenuItem onClick={closing((wish) => void run(() => wishlistApi.change(list.id, wish.id, { wanted: !wish.wanted })))}>
          {menu?.wish.wanted ? "Прибрати «Дуже хочу»" : "Дуже хочу"}
        </MenuItem>
        <MenuItem onClick={closing(setNoting)}>{menu?.wish.note ? "Змінити нотатку" : "Додати нотатку"}</MenuItem>
        <MenuItem onClick={closing((wish) => void run(() => wishlistApi.take(list.id, wish.id)))} sx={{ color: DARK_PINK }}>
          Прибрати зі списку
        </MenuItem>
      </Menu>
      {dialog === "edit" && (
        <WishlistEditorDialog
          list={list}
          onClose={() => setDialog(null)}
          onSaved={() => setDialog(null)}
          onDelete={async () => {
            setDialog(null);
            if (await run(() => wishlistApi.remove(list.id))) navigate(ROUTES.wishlists, { replace: true });
          }}
        />
      )}
      {dialog === "share" && <ShareWishlistDialog list={list} onClose={() => setDialog(null)} />}
      {dialog === "certificate" && (
        <CertificateDialog onClose={() => setDialog(null)} onAdd={(certificateSum) => run(() => wishlistApi.add(list.id, { certificateSum })).then(() => setDialog(null))} />
      )}
      {dialog === "reveal" && (
        <WishDialog title="Точно показати?" width={400} onClose={() => setDialog(null)}>
          <Box sx={{ display: "flex", justifyContent: "center" }}>
            <ListIcon icon="🙈" size={72} />
          </Box>
          <Box sx={{ fontSize: 15, lineHeight: 1.5, textAlign: "center", color: "#55555A" }}>Ви побачите, що вже обрали друзі. Сюрпризу більше не буде.</Box>
          <ToProductButton text="ЗАЛИШИТИ СЮРПРИЗ" icon={() => null} width="100%" height={48} onClick={() => setDialog(null)} />
          <TextButton onClick={() => void reveal()}>Так, показати</TextButton>
        </WishDialog>
      )}
      {noting && (
        <NoteDialog
          wish={noting}
          onClose={() => setNoting(null)}
          onSave={(note) => run(() => wishlistApi.change(list.id, noting.id, { note })).then(() => setNoting(null))}
        />
      )}
    </>
  );
}

function NoteDialog({ wish, onClose, onSave }: { wish: Wish; onClose: () => void; onSave: (note: string) => Promise<void> }) {
  const [note, setNote] = useState(wish.note ?? "");
  const [isSaving, setIsSaving] = useState(false);
  return (
    <WishDialog title="Нотатка для друзів" onClose={onClose}>
      <FlatTextField autoFocus multiline maxRows={5} placeholder="Наприклад: саме бежеві, не білі" value={note} inputProps={{ "aria-label": "Нотатка", maxLength: 200 }} onChange={(e) => setNote(e.target.value)} sx={{ height: "auto", minHeight: 52, py: 2 }} />
      <ToProductButton
        text="ЗБЕРЕГТИ"
        icon={() => null}
        width="100%"
        height={48}
        disabled={isSaving}
        onClick={() => {
          setIsSaving(true);
          void onSave(note);
        }}
      />
    </WishDialog>
  );
}

function CertificateDialog({ onClose, onAdd }: { onClose: () => void; onAdd: (sum: number) => Promise<void> }) {
  const [text, setText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const sum = parseSum(text);
  return (
    <WishDialog title="Сертифікат у список" onClose={onClose}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {PRESET_SUMS.map((preset) => (
          <Box
            key={preset}
            component="button"
            type="button"
            aria-pressed={sum === preset}
            onClick={() => setText(String(preset))}
            sx={{
              minHeight: 44, px: 2, borderRadius: "22px", border: `1px solid ${sum === preset ? "#161616" : "#D9D0D3"}`, backgroundColor: sum === preset ? "#161616" : "#ffffff",
              color: sum === preset ? "#ffffff" : "#161616", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}
          >
            {preset} грн
          </Box>
        ))}
      </Box>
      <FlatTextField placeholder="Інша сума, грн" value={text} inputProps={{ inputMode: "numeric", "aria-label": "Сума" }} onChange={(e) => setText(e.target.value ? String(Math.min(parseSum(e.target.value), 1_000_000) || "") : "")} />
      <ToProductButton
        text="ДОДАТИ"
        icon={() => null}
        width="100%"
        height={48}
        disabled={sum <= 0 || isSaving}
        onClick={() => {
          setIsSaving(true);
          void onAdd(sum);
        }}
      />
    </WishDialog>
  );
}
