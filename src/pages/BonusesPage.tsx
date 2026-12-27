import Box from "@mui/material/Box";
import { Navigate, useNavigate } from "react-router-dom";
import AccountPageLayout from "../components/account/AccountPageLayout";
import BonusBalanceCard from "../components/account/BonusBalanceCard";
import BonusTransactionRow from "../components/account/BonusTransactionRow";
import BonusTransactionRowSkeleton from "../components/account/BonusTransactionRowSkeleton";
import ToProductButton from "../components/common/ToProductButton";
import { useBonusHistory, useBonusInfo } from "../api/hooks";
import { colors } from "../theme/theme";
import { ROUTES } from "../routes";

/** The balance of the client, what expires next, and the history. */
export default function BonusesPage() {
  const navigate = useNavigate();
  const info = useBonusInfo();
  const history = useBonusHistory();
  const transactions = history.data?.pages.flat();

  if (info && !info.enabled) return <Navigate to={ROUTES.accountSettings} replace />;

  return (
    <AccountPageLayout active="bonuses">
      <Box sx={{ fontSize: 18, fontWeight: 600, mb: 3 }}>Бонуси</Box>

      <Box sx={{ mb: 4, maxWidth: 480 }}>
        <BonusBalanceCard />
        <Box sx={{ mt: 2 }}>
          <ToProductButton text="ТОВАРИ ЗА БОНУСИ" width="100%" to={ROUTES.bonuses} />
        </Box>
      </Box>

      <Box sx={{ fontSize: 15, fontWeight: 600, mb: 2 }}>Історія</Box>
      {history.isLoading && Array.from({ length: 4 }).map((_, i) => <BonusTransactionRowSkeleton key={i} />)}
      {transactions?.length === 0 && (
        <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>Бонусів ще не було.</Box>
      )}
      {transactions && transactions.length > 0 && (
        <Box sx={{
            px: 2,
            mb: 2,
            border: "1px solid rgba(0,0,0,0.08)",
            borderRadius: "20px",
            "&& > * + *": { borderTop: "1px solid rgba(0,0,0,0.08)" },
          }}>
          {transactions.map((t) => (
            <BonusTransactionRow
              key={t.id}
              transaction={t}
              onClick={t.orderNumber ? () => navigate(`${ROUTES.accountOrderDetail}${t.orderNumber}`) : undefined}
            />
          ))}
        </Box>
      )}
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
