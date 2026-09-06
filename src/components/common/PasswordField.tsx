import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import FlatTextField from "./FlatTextField";
import type { InputBaseProps } from "@mui/material/InputBase";

// FlatTextField with a show/hide toggle — used everywhere a password is
// entered (phone login/set-password, register, forgot/reset password,
// change password). NOT ported from Dart.
export default function PasswordField({ required, ...props }: InputBaseProps) {
  const [visible, setVisible] = useState(false);

  return (
    <FlatTextField
      {...props}
      type={visible ? "text" : "password"}
      required={required}
      endAdornment={
        <Box sx={{ display: "flex", alignItems: "center", gap: "4px" }}>
          {required && (
            <Box component="span" sx={{ color: "#e53935", fontSize: 16, lineHeight: 1, pointerEvents: "none" }}>
              *
            </Box>
          )}
          <IconButton
            type="button"
            // Doesn't submit the surrounding form and doesn't steal focus
            // from the field on click, matching native password-manager
            // reveal buttons.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setVisible((v) => !v)}
            edge="end"
            size="small"
            aria-label={visible ? "Приховати пароль" : "Показати пароль"}
            tabIndex={-1}
          >
            {visible ? (
              <VisibilityOffOutlinedIcon sx={{ fontSize: 20 }} />
            ) : (
              <VisibilityOutlinedIcon sx={{ fontSize: 20 }} />
            )}
          </IconButton>
        </Box>
      }
    />
  );
}
