import { useState } from "react";
import Box from "@mui/material/Box";
import NetworkImage from "../common/NetworkImage";
import ToProductButton from "../common/ToProductButton";
import PackageIcon from "../common/PackageIcon";
import { RatingSummary } from "../reviews/RatingStars";
import { prepareImageUrl } from "../../api/constants";
import { colors } from "../../theme/theme";
import { ROUTES } from "../../routes";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { productApi } from "../../api/services";
import { useBonusInfo } from "../../api/hooks";
import { bonusesFor } from "../../bonuses/bonuses";
import { useCart } from "../../cart/CartContext";
import type { OptimizedProductModel } from "../../api/types";

interface ProductCardProps {
  product: OptimizedProductModel;
  width?: number | string;
  /** Overrides the default "-X%" discount chip with a custom badge (e.g. "+300 ₴"). */
  badgeText?: string;
  /** Passed straight through to NetworkImage — see its doc comment. Only
   * ever set by ProductGrid on the first card of an above-the-fold grid. */
  priority?: boolean;
}

// Ported from lib/resources/widgets/product_item.dart
export default function ProductCard({ product, width = 264, badgeText, priority = false }: ProductCardProps) {
  const cart = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [cartHover, setCartHover] = useState(false);
  const finalPrice = product.price - (product.price * product.discount) / 100;
  const bonuses = bonusesFor(useBonusInfo(), product.id, finalPrice);
  const outOfStock = !product.isInStore || product.price === 0;
  const badge = badgeText ?? (product.discount > 0 ? `-${product.discount}%` : null);
  const inCart = cart.isInCart(product.id);

  // Adds 1 unit straight from the card — the product page's own
  // ProductDescription flow (with its quantity stepper) still handles
  // choosing a specific count; this is just the quick "grab one" path so
  // people don't have to open every product to buy it.
  const handleAddToCart = async () => {
    if (outOfStock || inCart || isAdding) return;
    // The list payload doesn't include variants, so check the full product
    // first: a product that needs a size/color/flavor pick can't be added
    // blindly — send the customer to its page to choose one.
    setIsAdding(true);
    try {
      const full = await queryClient.fetchQuery({
        queryKey: ["product", product.id],
        queryFn: () => productApi.getById(product.id),
        staleTime: 5 * 60 * 1000,
      });
      if (full.smells && full.smells.length > 0) {
        navigate(`${ROUTES.product}${product.id}`);
        return;
      }
    } catch {
      // Couldn't verify — safer to let them choose on the product page.
      navigate(`${ROUTES.product}${product.id}`);
      return;
    } finally {
      setIsAdding(false);
    }
    cart.addItem({
      productId: product.id,
      productTitle: product.title,
      productPrice: product.price,
      productImage: prepareImageUrl(product.image),
      count: 1,
      discount: product.discount,
    });
  };

  return (
    <Box sx={{ width, minHeight: 404, display: "flex", flexDirection: "column" }}>
      <Box sx={{ width, height: 200, flexShrink: 0, position: "relative" }}>
        <NetworkImage src={prepareImageUrl(product.image)} alt={product.title} priority={priority} />
        {badge && (
          <Box
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              backgroundColor: badgeText ? colors.orangeColor : "#FF5F5F",
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 700,
              borderRadius: "8px",
              px: "10px",
              py: "4px",
            }}
          >
            {badge}
          </Box>
        )}
      </Box>

      <Box
        sx={{
          mt: 2,
          mb: "4px",
          flexShrink: 0,
          fontWeight: 700,
          fontSize: 16,
          lineHeight: 1.3,
          height: `${16 * 1.3 * 2}px`,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          textOverflow: "ellipsis",
        }}
      >
        {product.title}
      </Box>
      <Box
        sx={{
          flexShrink: 0,
          fontSize: 13,
          lineHeight: 1.3,
          height: `${13 * 1.3 * 2}px`,
          color: colors.additionalTextColor,
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          textOverflow: "ellipsis",
        }}
      >
        {product.subTitle}
      </Box>
      <Box sx={{ mt: "6px", flexShrink: 0 }}>
        <RatingSummary productId={product.id} compact />
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, my: 2 }}>
          {product.discount > 0 && (
            <Box
              component="span"
              sx={{ fontSize: 15, color: "grey.500", textDecoration: "line-through", textDecorationColor: "#ff5252" }}
            >
              {product.price.toFixed(2)} ₴
            </Box>
          )}
          <Box component="span" sx={{ fontSize: 15, fontWeight: 900 }}>
            {finalPrice.toFixed(2)} ₴
          </Box>
          {bonuses > 0 && (
            <Box
              component="span"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                backgroundColor: "#DD5D79",
                color: "#ffffff",
                borderRadius: "999px",
                fontSize: 11,
                fontWeight: 700,
                px: "8px",
                py: "2px",
              }}
            >
              +{bonuses} Б
            </Box>
          )}
          {outOfStock && (
            <Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: "#e53935" }}>
              немає в наявності
            </Box>
          )}
        </Box>
        <Box sx={{ display: "flex", alignItems: "stretch", gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <ToProductButton width="100%" to={`${ROUTES.product}${product.id}`} />
          </Box>
          <Box
            component="button"
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock}
            onMouseEnter={() => setCartHover(true)}
            onMouseLeave={() => setCartHover(false)}
            aria-label={inCart ? "Товар у кошику" : "Додати в кошик"}
            title={inCart ? "Товар у кошику" : "Додати в кошик"}
            sx={{
              flexShrink: 0,
              width: 42,
              height: 42,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `1px solid ${inCart ? "#4caf50" : "#161616"}`,
              borderRadius: "6px",
              backgroundColor: outOfStock ? "#c4c4c4" : inCart ? "#4caf50" : cartHover ? "#ffffff" : "#161616",
              borderColor: outOfStock ? "#c4c4c4" : inCart ? "#4caf50" : "#161616",
              cursor: outOfStock || inCart ? "default" : "pointer",
              transition: "background-color 200ms ease-in-out",
              fontFamily: "inherit",
              p: 0,
            }}
          >
            {inCart ? (
              <Box component="span" sx={{ color: "#ffffff", fontSize: 18, lineHeight: 1, fontWeight: 700 }}>
                ✓
              </Box>
            ) : (
              <PackageIcon color={cartHover ? "#161616" : "#ffffff"} width={16} />
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
