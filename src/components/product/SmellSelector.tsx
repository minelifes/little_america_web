import Box from "@mui/material/Box";
import type { ProductSmell } from "../../api/types";

interface SmellSelectorProps {
  smells: ProductSmell[];
  selected: ProductSmell | null;
  onSelect: (smell: ProductSmell) => void;
}

// Ported from lib/resources/widgets/smell_selector_widget.dart — pill buttons,
// black fill when selected/hovered, 26px tall, 8px radius.
export default function SmellSelector({ smells, selected, onSelect }: SmellSelectorProps) {
  return (
    <Box role="radiogroup" aria-label="Розмір/Колір/Смак" sx={{ display: "flex", flexWrap: "wrap", gap: "8px 3px" }}>
      {smells.map((smell) => {
        const isSelected = selected?.id === smell.id;
        return (
          <Box
            key={smell.id}
            component="button"
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(smell)}
            sx={{
              height: 26,
              px: 2,
              fontFamily: "inherit",
              fontSize: 14,
              cursor: "pointer",
              border: "1px solid #000",
              borderRadius: "8px",
              backgroundColor: isSelected ? "#000" : "#fff",
              color: isSelected ? "#fff" : "#000",
              transition: "background-color 200ms ease-in-out, color 200ms ease-in-out",
              "&:hover": { backgroundColor: "#000", color: "#fff" },
            }}
          >
            {smell.title}
          </Box>
        );
      })}
    </Box>
  );
}
