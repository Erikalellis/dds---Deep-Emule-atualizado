import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { type ComponentProps } from "react";

export function IconSymbol({
  size = 24,
  color,
  name,
  style,
}: {
  size?: number;
  color?: string;
  name: ComponentProps<typeof MaterialIcons>["name"];
  style?: any;
}) {
  return (
    <MaterialIcons
      name={name}
      size={size}
      color={color}
      style={style}
    />
  );
}
