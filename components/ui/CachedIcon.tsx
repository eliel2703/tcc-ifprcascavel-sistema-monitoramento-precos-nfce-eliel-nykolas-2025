import React, { memo } from "react";
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
} from "@expo/vector-icons";

interface CachedIconProps {
  iconFamily: "Ionicons" | "MaterialCommunityIcons" | "FontAwesome5";
  iconName: string;
  size?: number;
  color?: string;
}


const CachedIconComponent: React.FC<CachedIconProps> = ({
  iconFamily,
  iconName,
  size = 24,
  color = "#000",
}) => {

  switch (iconFamily) {
    case "Ionicons":
      return <Ionicons name={iconName as any} size={size} color={color} />;

    case "MaterialCommunityIcons":
      return (
        <MaterialCommunityIcons
          name={iconName as any}
          size={size}
          color={color}
        />
      );

    case "FontAwesome5":
      return <FontAwesome5 name={iconName as any} size={size} color={color} />;

    default:
      return (
        <MaterialCommunityIcons
          name="help-circle-outline"
          size={size}
          color={color}
        />
      );
  }
};


export const CachedIcon = memo(CachedIconComponent);

export default CachedIcon;
