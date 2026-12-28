import { useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import FlatTextField from "../common/FlatTextField";
import { useCertificateGreetings } from "../../api/hooks";
import { colors } from "../../theme/theme";

interface GreetingFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
}

/** An empty field for the client's own words, with ready texts in a dialog. */
export default function GreetingField({ label, placeholder, value, onChange, maxLength }: GreetingFieldProps) {
  const { data: greetings } = useCertificateGreetings();
  const [picking, setPicking] = useState(false);

  return (
    <Box>
      <FlatTextField
        multiline
        minRows={3}
        placeholder={placeholder}
        value={value}
        inputProps={{ maxLength, "aria-label": label }}
        // Pasted lines would not fit on the certificate.
        onChange={(e) => onChange(e.target.value.replace(/\s*\n\s*/g, " "))}
        sx={{ height: "auto", py: "14px", lineHeight: 1.5 }}
      />
      <Box sx={{ mt: "4px", textAlign: "right", fontSize: 12, color: colors.additionalTextColor }}>
        {value.length}/{maxLength}
      </Box>
      {greetings && greetings.length > 0 && (
        <Box
          component="button"
          type="button"
          onClick={() => setPicking(true)}
          sx={{
            mt: "4px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            width: "100%",
            minHeight: 48,
            px: 2,
            py: 1,
            border: "none",
            borderRadius: "12px",
            backgroundColor: "#fdeff3",
            color: colors.mainTextColor,
            fontFamily: "inherit",
            fontSize: 13,
            textAlign: "left",
            cursor: "pointer",
          }}
        >
          Ми підготували для вас шаблони привітань
          <Box component="b" sx={{ color: "#b7446f" }}>
            Обрати
          </Box>
        </Box>
      )}

      <Dialog
        open={picking}
        onClose={() => setPicking(false)}
        fullWidth
        maxWidth="xs"
        aria-labelledby="greetings-title"
        slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pl: 3, pr: 1.5, pt: 2, pb: 1 }}>
          <Box id="greetings-title" component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 700 }}>
            Шаблони привітань
          </Box>
          <IconButton aria-label="Закрити" onClick={() => setPicking(false)}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Box sx={{ px: 3, pt: 1, pb: 3, overflowY: "auto", display: "flex", flexDirection: "column", gap: 1.5 }}>
          {greetings?.map((greeting) => (
            <Box
              key={greeting.id}
              component="button"
              type="button"
              onClick={() => {
                onChange(greeting.text.slice(0, maxLength));
                setPicking(false);
              }}
              sx={{
                flexShrink: 0,
                p: 2,
                border: "1px solid rgba(0,0,0,0.1)",
                borderRadius: "14px",
                background: "none",
                color: colors.mainTextColor,
                fontFamily: "inherit",
                fontSize: 14,
                lineHeight: 1.5,
                textAlign: "left",
                cursor: "pointer",
                "&:hover": { backgroundColor: "#fdeff3" },
              }}
            >
              <Box component="b" sx={{ display: "block", mb: "4px" }}>
                {greeting.title}
              </Box>
              {greeting.text}
            </Box>
          ))}
        </Box>
      </Dialog>
    </Box>
  );
}
