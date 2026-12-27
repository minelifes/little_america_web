import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import { bonusWord, monthsText } from "../../bonuses/bonuses";
import { colors } from "../../theme/theme";
import type { BonusInfo } from "../../api/types";

/** How bonuses are earned and spent, with the numbers from the settings. */
export default function AboutBonuses({ info, onClose }: { info: BonusInfo; onClose: () => void }) {
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="about-bonuses"
      slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
    >
      <IconButton aria-label="Закрити" onClick={onClose} sx={{ position: "absolute", right: 10, top: 10 }}>
        <CloseIcon />
      </IconButton>
      <Box sx={{ p: 3 }}>
        <Box id="about-bonuses" sx={{ pr: 5, fontSize: 18, fontWeight: 700 }}>
          Що таке бонуси
        </Box>
        <Box sx={{ fontSize: 14, lineHeight: 1.5, color: colors.additionalTextColor, "& p": { m: 0, mt: 1.5 } }}>
          <p>
            За кожні {info.spentSum} ₴, витрачені на товари, ви отримуєте {info.coins} {bonusWord(info.coins)}.
          </p>
          <p>Бонуси з'являться на вашому рахунку після оплати або виконання замовлення.</p>
          {!!info.expireMonths && <p>Вони діють {monthsText(info.expireMonths)}, далі згорають.</p>}
          <p>Бонусами можна оплатити товари з розділу «Товари за бонуси».</p>
          <p>Доставка, подарункові сертифікати та знижка за купоном бонусів не дають.</p>
        </Box>
      </Box>
    </Dialog>
  );
}
