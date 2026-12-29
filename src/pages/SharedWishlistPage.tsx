import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import FlatTextField from "../components/common/FlatTextField";
import PackageIcon from "../components/common/PackageIcon";
import ToProductButton from "../components/common/ToProductButton";
import WishCard, { wishGrid } from "../components/wishlists/WishCard";
import { BellIcon, CheckIcon, CrossIcon } from "../components/wishlists/icons";
import { ErrorText, ListIcon, SquareButton, WishDialog, WishPicture } from "../components/wishlists/parts";
import { DARK_PINK, GREEN, SOFT } from "../components/wishlists/styles";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../cart/CartContext";
import { storageImageUrl } from "../api/constants";
import { apiErrorText, errorStatus } from "../api/errors";
import { wishlistApi } from "../api/services";
import type { SharedWishlist, Wish } from "../api/types";
import { canBuyWish, daysLeft, eventText, guestEmail, guestName, wishAbout, wishPrice, wishTitle } from "../wishlists/wishlists";
import { ROUTES } from "../routes";
import { useSeo } from "../seo/useSeo";
import { colors } from "../theme/theme";
import { Empty, WishPage } from "./WishlistsPage";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** A list that somebody shared. No account is needed. */
export default function SharedWishlistPage() {
  const { shareId = "" } = useParams();
  const { isLoggedIn } = useAuth();
  // Not the same for the owner and for guests.
  const key = ["wishlist", shareId, isLoggedIn];
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: key,
    queryFn: () => wishlistApi.shared(shareId),
    retry: (count, e) => count < 1 && errorStatus(e) !== 404,
  });
  useSeo({ title: data ? `${data.list.icon} ${data.list.title}` : "Бажанки", noindex: true });

  if (data?.isOwner) return <Navigate to={`${ROUTES.wishlists}/${data.list.id}`} state={{ isOwner: true }} replace />;
  // Opened by the address of the owner's page.
  if (data?.list.shareId && data.list.shareId !== shareId) return <Navigate to={`${ROUTES.wishlist}${data.list.shareId}`} replace />;
  return (
    <WishPage>
      {isLoading && <Skeleton variant="rounded" height={80} />}
      {!data && error && errorStatus(error) === 404 && (
        <Empty text="Такого списку немає, або власник ще не поділився ним чи замінив посилання. Попросіть друга надіслати нове.">
          <ToProductButton text="НА ГОЛОВНУ" width={200} height={44} to={ROUTES.home} />
        </Empty>
      )}
      {!data && error && errorStatus(error) !== 404 && (
        <Empty text="Не вдалося завантажити список.">
          <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} height={44} onClick={() => void refetch()} />
        </Empty>
      )}
      {data && <Content data={data} shareId={shareId} queryKey={key} />}
    </WishPage>
  );
}

function Content({ data, shareId, queryKey }: { data: SharedWishlist; shareId: string; queryKey: unknown[] }) {
  const { list, isSaved } = data;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { isLoggedIn, open } = useAuth();
  const cart = useCart();
  const [marking, setMarking] = useState<Wish | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const owner = list.owner || "Власник";

  const run = async (action: () => Promise<SharedWishlist>) => {
    setIsBusy(true);
    setError(null);
    try {
      queryClient.setQueryData(queryKey, await action());
      return true;
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося зберегти. Спробуйте ще раз."));
      // Somebody was faster, or the owner changed the list.
      void queryClient.invalidateQueries({ queryKey });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const buy = (wish: Wish) => {
    const ref = { shareId, itemId: wish.id };
    if (wish.certificateSum !== undefined) return navigate(ROUTES.certificates, { state: { sum: wish.certificateSum, wish: ref } });
    if (!wish.product) return;
    // The guest chooses the variant on the page of the product.
    if (wish.anySmell) return navigate(`${ROUTES.product}${wish.product.id}`, { state: { wish: ref } });
    cart.addItem({
      productId: wish.product.id,
      smell: wish.smellId !== undefined ? { id: wish.smellId, title: wish.smell ?? "" } : undefined,
      productTitle: wish.product.title,
      productPrice: wish.product.price,
      productImage: wish.product.image ? storageImageUrl(wish.product.image) : "",
      count: 1,
      discount: wish.product.discount,
      wishes: [ref],
    });
    cart.open();
  };

  return (
    <>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "18px", mb: 3 }}>
        <ListIcon icon={list.icon} size={80} />
        <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
          <Box component="h1" sx={{ m: 0, fontSize: { xs: 24, sm: 30 }, fontWeight: 700, lineHeight: 1.2, overflowWrap: "anywhere" }}>
            {list.title}
          </Box>
          <Box sx={{ mt: "6px", fontSize: 15, color: colors.additionalTextColor }}>
            {[list.owner && `Бажанки: ${list.owner}`, list.eventDate && eventText(list.eventDate)].filter(Boolean).join(" · ")}
          </Box>
        </Box>
        <ToProductButton
          text={isSaved ? "ЗБЕРЕЖЕНО" : list.eventDate && daysLeft(list.eventDate) >= 0 ? "ЗБЕРЕГТИ Й НАГАДАТИ" : "ЗБЕРЕГТИ СПИСОК"}
          outlined={!isSaved}
          width={240}
          height={44}
          disabled={isBusy}
          icon={(color) => (isSaved ? <CheckIcon size={19} color={color} /> : <BellIcon size={19} color={color} />)}
          onClick={() => {
            if (!isLoggedIn) return open(undefined, "Увійдіть, щоб зберегти список і отримати нагадування.");
            void run(() => wishlistApi.keep(shareId, !isSaved)).then(() => queryClient.invalidateQueries({ queryKey: ["account", "wishlists"] }));
          }}
        />
      </Box>
      <Box sx={{ backgroundColor: "#F6F4F5", borderRadius: "16px", p: "16px 20px", mb: "30px", fontSize: 15, lineHeight: 1.5 }}>
        {list.marksOn
          ? `Позначте, що подаруєте. ${owner} цього не побачить, а інші гості оберуть щось інше. Входити в акаунт не потрібно.`
          : "Оберіть, що подарувати. Позначки для гостей у цьому списку вимкнені."}
      </Box>
      <Box sx={{ mb: error ? 2 : 0 }}>
        <ErrorText>{error}</ErrorText>
      </Box>

      {list.items.length === 0 && <Empty text="У списку поки нічого немає. Зазирніть пізніше." />}
      <Box sx={wishGrid}>
        {list.items.map((wish) => {
          const { mark } = wish;
          const others = mark && !mark.mine;
          return (
            <WishCard key={wish.id} wish={wish} isTaken={others || wish.removed}>
              {wish.removed && <Box sx={{ fontSize: 13, color: colors.additionalTextColor }}>Цього вже немає у списку</Box>}
              {others ? (
                <Box
                  sx={{
                    minHeight: 44, px: 1, borderRadius: "6px", backgroundColor: "#EAF6EF", color: GREEN, fontSize: 14, fontWeight: 700, overflowWrap: "anywhere",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 1,
                  }}
                >
                  <CheckIcon size={18} />
                  Вже обрано{mark.name ? ` · ${mark.name}` : ""}
                </Box>
              ) : (
                <>
                  {mark && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: "6px", fontSize: 13, fontWeight: 700, color: DARK_PINK }}>
                      <CheckIcon size={16} />
                      {mark.bought ? "Ви вже купили це" : "Ви подаруєте це"}
                    </Box>
                  )}
                  {!mark?.bought && (
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        {mark || !list.marksOn ? (
                          <ToProductButton text="КУПИТИ" width="100%" height={44} disabled={!canBuyWish(wish)} icon={(color) => <PackageIcon color={color} width={16} />} onClick={() => buy(wish)} />
                        ) : (
                          <ToProductButton text="Я ПОДАРУЮ" width="100%" height={44} disabled={isBusy || !canBuyWish(wish)} icon={() => null} onClick={() => setMarking(wish)} />
                        )}
                      </Box>
                      {mark && (
                        <SquareButton label="Скасувати" disabled={isBusy} onClick={() => void run(() => wishlistApi.unmark(shareId, wish.id))}>
                          <CrossIcon size={20} />
                        </SquareButton>
                      )}
                      {!mark && list.marksOn && (
                        <SquareButton label="Купити" disabled={!canBuyWish(wish)} onClick={() => buy(wish)}>
                          <PackageIcon color={canBuyWish(wish) ? "#161616" : "#c4c4c4"} width={17} />
                        </SquareButton>
                      )}
                    </Box>
                  )}
                </>
              )}
            </WishCard>
          );
        })}
      </Box>
      {marking && (
        <MarkDialog
          wish={marking}
          needsEmail={Boolean(data.needsEmail) && marking.certificateSum === undefined}
          isBusy={isBusy}
          onClose={() => setMarking(null)}
          onMark={(name, email, isBuying) => {
            guestName(name);
            if (email !== undefined) guestEmail(email);
            void run(() => wishlistApi.mark(shareId, marking.id, name, email || undefined)).then((done) => {
              setMarking(null);
              if (done && isBuying) buy(marking);
            });
          }}
        />
      )}
    </>
  );
}

interface MarkDialogProps {
  wish: Wish;
  needsEmail: boolean;
  isBusy: boolean;
  onClose: () => void;
  onMark: (name: string, email: string | undefined, isBuying: boolean) => void;
}

function MarkDialog({ wish, needsEmail, isBusy, onClose, onMark }: MarkDialogProps) {
  const [name, setName] = useState(() => guestName());
  const [email, setEmail] = useState(() => guestEmail());
  const [isWrong, setIsWrong] = useState(false);
  const mark = (isBuying: boolean) => {
    const address = email.trim();
    if (needsEmail && address && !EMAIL.test(address)) return setIsWrong(true);
    onMark(name.trim(), needsEmail ? address : undefined, isBuying);
  };
  const price = wishPrice(wish);
  return (
    <WishDialog title="Ви подаруєте це?" onClose={onClose}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 72, height: 72, flexShrink: 0, borderRadius: "14px", overflow: "hidden" }}>
          <WishPicture wish={wish} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ fontSize: 15, fontWeight: 700 }}>{wishTitle(wish)}</Box>
          <Box sx={{ mt: "3px", fontSize: 13, color: colors.additionalTextColor }}>
            {[wishAbout(wish), price !== undefined && `${price.toFixed(2)} ₴`].filter(Boolean).join(" · ")}
          </Box>
        </Box>
      </Box>
      <Box>
        <Box sx={{ mb: 1, fontSize: 14, fontWeight: 700 }}>
          Ваше ім’я <Box component="span" sx={{ fontWeight: 400, color: colors.additionalTextColor }}>(необов’язково)</Box>
        </Box>
        <FlatTextField value={name} inputProps={{ "aria-label": "Ваше ім’я", maxLength: 60 }} onChange={(e) => setName(e.target.value)} />
        <Box sx={{ mt: "6px", fontSize: 13, color: colors.additionalTextColor }}>Його побачать інші гості</Box>
      </Box>
      {needsEmail && (
        <Box>
          <Box sx={{ mb: 1, fontSize: 14, fontWeight: 700 }}>
            Email <Box component="span" sx={{ fontWeight: 400, color: colors.additionalTextColor }}>(необов’язково)</Box>
          </Box>
          <FlatTextField
            type="email"
            autoComplete="email"
            value={email}
            error={isWrong}
            inputProps={{ "aria-label": "Email", "aria-invalid": isWrong, maxLength: 200 }}
            onChange={(e) => {
              setEmail(e.target.value);
              setIsWrong(false);
            }}
          />
          <Box role={isWrong ? "alert" : undefined} sx={{ mt: "6px", fontSize: 13, color: isWrong ? "#d32f2f" : colors.additionalTextColor }}>
            {isWrong ? "Перевірте адресу" : "Напишемо, якщо товар закінчується. Адресу ніхто не побачить"}
          </Box>
        </Box>
      )}
      <Box sx={{ backgroundColor: SOFT, borderRadius: "14px", p: "12px 14px", fontSize: 13, lineHeight: 1.5 }}>
        {wish.certificateSum !== undefined
          ? "Позначку побачать інші гості й оберуть щось інше."
          : "Позначка не резервує товар у магазині. Щоб він точно дістався вам, купіть одразу."}
      </Box>
      {canBuyWish(wish) && (
        <ToProductButton text="ПОЗНАЧИТИ Й КУПИТИ" width="100%" height={48} disabled={isBusy} icon={(color) => <PackageIcon color={color} width={17} />} onClick={() => mark(true)} />
      )}
      <ToProductButton text="ЛИШЕ ПОЗНАЧИТИ" outlined width="100%" height={48} disabled={isBusy} icon={() => null} onClick={() => mark(false)} />
    </WishDialog>
  );
}
