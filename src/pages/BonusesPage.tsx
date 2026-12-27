import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { Navigate, useNavigate } from "react-router-dom";
import AccountPageLayout from "../components/account/AccountPageLayout";
import BonusPill from "../components/account/BonusPill";
import BonusTransactionRow from "../components/account/BonusTransactionRow";
import BonusTransactionRowSkeleton from "../components/account/BonusTransactionRowSkeleton";
import ToProductButton from "../components/common/ToProductButton";
import { useBonusBalance, useBonusHistory, useBonusInfo } from "../api/hooks";
import { apiErrorText } from "../api/errors";
import { dayText } from "../bonuses/bonuses";
import { colors } from "../theme/theme";
import { ROUTES } from "../routes";

/** The balance of the client, what expires next, and the history. */
export default function BonusesPage() {
  const navigate = useNavigate();
  const info = useBonusInfo();
  const { data: wallet, error, refetch } = useBonusBalance();
  const history = useBonusHistory();
  const transactions = history.data?.pages.flat();

  if (info && !info.enabled) return <Navigate to={ROUTES.accountSettings} replace />;

  return (
    <AccountPageLayout active="bonuses">
      <Box sx={{ fontSize: 18, fontWeight: 600, mb: 3 }}>Бонуси</Box>

      <Box sx={{ p: 3, mb: 4, borderRadius: "16px", backgroundColor: "#FBEFF1" }}>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, fontSize: 15 }}>
            Ваш баланс:
            {wallet ? (
              <BonusPill points={wallet.balance} isLarge />
            ) : (
              !error && <Skeleton variant="rounded" width={80} height={36} sx={{ borderRadius: "999px" }} />
            )}
          </Box>
          <ToProductButton text="ТОВАРИ ЗА БОНУСИ" width={220} to={ROUTES.bonuses} />
        </Box>
        {error && !wallet && (
          <Box sx={{ mt: 2 }}>
            <Box sx={{ mb: 2, fontSize: 14 }}>{apiErrorText(error, "Не вдалося завантажити баланс.")}</Box>
            <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} onClick={() => refetch()} />
          </Box>
        )}
        {wallet?.expiring.slice(0, 3).map(({ amount, until }) => (
          <Box key={until} sx={{ mt: 1.5, fontSize: 13, color: colors.additionalTextColor }}>
            {amount} Б діють до {dayText(until)}
          </Box>
        ))}
        {info && (
          <Box sx={{ mt: 1.5, fontSize: 13, color: colors.additionalTextColor }}>
            За кожні {info.spentSum} ₴, витрачені на товари, ви отримуєте {info.coins} Б.
          </Box>
        )}
      </Box>

      <Box sx={{ fontSize: 15, fontWeight: 600, mb: 2 }}>Історія</Box>
      {history.isLoading && Array.from({ length: 4 }).map((_, i) => <BonusTransactionRowSkeleton key={i} />)}
      {transactions?.length === 0 && (
        <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>Бонусів ще не було.</Box>
      )}
      {transactions?.map((t) => (
        <BonusTransactionRow
          key={t.id}
          transaction={t}
          onClick={t.orderNumber ? () => navigate(`${ROUTES.accountOrderDetail}${t.orderNumber}`) : undefined}
        />
      ))}
      {history.hasNextPage && (
        <ToProductButton
          text="ПОКАЗАТИ ЩЕ"
          icon={() => null}
          width={200}
          disabled={history.isFetchingNextPage}
          onClick={() => history.fetchNextPage()}
        />
      )}
    </AccountPageLayout>
  );
}
