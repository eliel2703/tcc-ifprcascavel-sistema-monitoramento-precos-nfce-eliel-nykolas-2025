import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  TextInput,
  Dimensions,
} from "react-native";
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
} from "@expo/vector-icons";

const { width } = Dimensions.get("window");

interface IconSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectIcon: (iconFamily: string, iconName: string) => void;
  selectedIconFamily?: string;
  selectedIcon?: string;
}


const IONICONS = [
  "add-circle",
  "alert-circle",
  "basket",
  "beer",
  "bicycle",
  "book",
  "briefcase",
  "brush",
  "bug",
  "bulb",
  "cafe",
  "calculator",
  "calendar",
  "camera",
  "car",
  "cart",
  "cash",
  "chatbubble",
  "checkmark-circle",
  "clipboard",
  "close-circle",
  "cloud",
  "code",
  "construct",
  "cube",
  "cut",
  "desktop",
  "diamond",
  "document",
  "download",
  "earth",
  "egg",
  "eye",
  "fast-food",
  "film",
  "finger-print",
  "fish",
  "fitness",
  "flame",
  "flash",
  "flask",
  "flower",
  "folder",
  "football",
  "game-controller",
  "gift",
  "glasses",
  "earth",
  "golf",
  "hammer",
  "happy",
  "hardware-chip",
  "headset",
  "heart",
  "help-circle",
  "home",
  "ice-cream",
  "image",
  "infinite",
  "information-circle",
  "key",
  "laptop",
  "leaf",
  "library",
  "location",
  "lock-closed",
  "magnet",
  "mail",
  "man",
  "map",
  "medal",
  "medical",
  "megaphone",
  "mic",
  "moon",
  "musical-note",
  "newspaper",
  "notifications",
  "nutrition",
  "paw",
  "pencil",
  "people",
  "person",
  "phone-portrait",
  "pie-chart",
  "pin",
  "pizza",
  "airplane",
  "planet",
  "play-circle",
  "power",
  "pricetag",
  "print",
  "pulse",
  "push",
  "qr-code",
  "radio",
  "rainy",
  "restaurant",
  "ribbon",
  "rocket",
  "rose",
  "sad",
  "save",
  "scan",
  "school",
  "search",
  "settings",
  "shapes",
  "share",
  "shield",
  "shirt",
  "snow",
  "sparkles",
  "speedometer",
  "star",
  "stats-chart",
  "stop-circle",
  "stopwatch",
  "subway",
  "sunny",
  "swap-horizontal",
  "sync",
  "tennisball",
  "terminal",
  "thermometer",
  "thumbs-up",
  "thunderstorm",
  "time",
  "timer",
  "today",
  "train",
  "trash",
  "trophy",
  "tv",
  "umbrella",
  "videocam",
  "volume-high",
  "walk",
  "warning",
  "watch",
  "water",
  "wifi",
  "wine",
  "woman",
];

const MATERIAL_COMMUNITY_ICONS = [
  "account",
  "airplane",
  "alarm",
  "alert",
  "alpha-a",
  "ambulance",
  "anchor",
  "android",
  "apple",
  "archive",
  "arrow-down",
  "arrow-left",
  "arrow-right",
  "arrow-up",
  "auto-fix",
  "baby",
  "baby-carriage",
  "backburger",
  "bag-personal",
  "baguette",
  "balloon",
  "bandage",
  "bank",
  "barcode",
  "baseball",
  "basket",
  "basketball",
  "battery",
  "beach",
  "beaker",
  "bed",
  "bee",
  "bell",
  "bike",
  "bird",
  "bitcoin",
  "blender",
  "book",
  "bookmark",
  "bottle-soda",
  "bottle-tonic",
  "bottle-wine",
  "bow-tie",
  "bowl",
  "bowl-mix",
  "box",
  "brain",
  "bread-slice",
  "bridge",
  "briefcase",
  "broom",
  "brush",
  "bucket",
  "bug",
  "bus",
  "cake",
  "cake-variant",
  "calculator",
  "calendar",
  "camera",
  "campfire",
  "candle",
  "candy",
  "car",
  "card",
  "carrot",
  "cart",
  "cash",
  "castle",
  "cat",
  "cellphone",
  "chair-school",
  "chart-bar",
  "chart-line",
  "chart-pie",
  "cheese",
  "chili-hot",
  "church",
  "city",
  "clipboard",
  "clock",
  "close-circle",
  "cloud",
  "clover",
  "coffee",
  "cog",
  "currency-usd",
  "compass",
  "cookie",
  "corn",
  "cow",
  "credit-card",
  "crown",
  "cup",
  "cup-water",
  "cupcake",
  "database",
  "death-star",
  "delete",
  "diamond",
  "dice-multiple",
  "dog",
  "door",
  "download",
  "drawing",
  "duck",
  "dumbbell",
  "earth",
  "egg",
  "email",
  "emoticon",
  "engine",
  "eye",
  "face-woman",
  "factory",
  "fan",
  "ferry",
  "file",
  "film",
  "fire",
  "fish",
  "flag",
  "flash",
  "flask",
  "flower",
  "folder",
  "food-apple",
  "food-drumstick",
  "food-hot-dog",
  "food-steak",
  "food-turkey",
  "food-variant",
  "football",
  "forklift",
  "fountain",
  "fruit-cherries",
  "fruit-citrus",
  "fruit-grapes",
  "fruit-pineapple",
  "fruit-watermelon",
  "fuel",
  "garage",
  "gate",
  "gift",
  "github",
  "glass-wine",
  "glasses",
  "earth",
  "golf",
  "google",
  "guitar-acoustic",
  "hand-wash",
  "hanger",
  "headphones",
  "heart",
  "helicopter",
  "help-circle",
  "home",
  "horse",
  "hospital",
  "food-hot-dog",
  "ice-cream",
  "image",
  "information",
  "jellyfish",
  "key",
  "keyboard",
  "kite",
  "knife",
  "ladder",
  "lamp",
  "laptop",
  "layers",
  "leaf",
  "library",
  "lipstick",
  "lock",
  "lotion",
  "magnify",
  "map",
  "map-marker",
  "medal",
  "medical-bag",
  "microphone",
  "microscope",
  "mirror",
  "monitor",
  "moon-full",
  "motorbike",
  "mouse",
  "muffin",
  "music",
  "nail",
  "noodles",
  "notebook",
  "peanut",
  "oil",
  "package",
  "palette",
  "palm-tree",
  "paper-roll",
  "paw",
  "peanut",
  "pen",
  "pencil",
  "spray-bottle",
  "phone",
  "piano",
  "pill",
  "pin",
  "pizza",
  "airplane",
  "police-badge",
  "popcorn",
  "pot",
  "power",
  "printer",
  "puzzle",
  "qrcode",
  "radio",
  "razor-single-edge",
  "recycle",
  "rice",
  "ring",
  "robot",
  "rocket",
  "ruler",
  "run",
  "sack",
  "sale",
  "satellite",
  "sausage",
  "saw-blade",
  "scale",
  "school",
  "content-cut",
  "scooter",
  "seal",
  "seed",
  "server",
  "shield",
  "ferry",
  "shoe-formal",
  "shopping",
  "shovel",
  "shower",
  "silo",
  "skateboard",
  "skull",
  "snowflake",
  "soccer",
  "sofa",
  "solar-panel",
  "space-invaders",
  "spoon-sugar",
  "spray",
  "spray-bottle",
  "square",
  "square-rounded",
  "star",
  "store",
  "stove",
  "subway",
  "bag-suitcase",
  "weather-sunny",
  "sword",
  "needle",
  "table-chair",
  "tape-measure",
  "taxi",
  "tea",
  "teddy-bear",
  "television",
  "tennis",
  "tent",
  "thermometer",
  "thumb-up",
  "ticket",
  "toaster",
  "tooth",
  "toothbrush-paste",
  "tractor",
  "train",
  "trash-can",
  "tree",
  "trophy",
  "truck",
  "tshirt-crew",
  "umbrella",
  "unicorn",
  "upload",
  "van-utility",
  "violin",
  "volume-high",
  "wall",
  "wallet",
  "washing-machine",
  "watch",
  "water",
  "weather-cloudy",
  "web",
  "weight",
  "wheelchair",
  "wifi",
  "window-open",
  "wrench",
  "zodiac-aquarius",
];

const FONTAWESOME5_ICONS = [
  "address-book",
  "apple-alt",
  "baby",
  "baby-carriage",
  "shopping-bag",
  "bacon",
  "id-badge",
  "balance-scale",
  "bowling-ball",
  "band-aid",
  "barcode",
  "baseball-ball",
  "basketball-ball",
  "bath",
  "battery-full",
  "bed",
  "beer",
  "bell",
  "bicycle",
  "binoculars",
  "birthday-cake",
  "blender",
  "book",
  "book-open",
  "bookmark",
  "box",
  "bread-slice",
  "briefcase",
  "broom",
  "brush",
  "bug",
  "building",
  "bullhorn",
  "bus",
  "calculator",
  "calendar",
  "camera",
  "campground",
  "candy-cane",
  "car",
  "carrot",
  "cat",
  "certificate",
  "chair",
  "cheese",
  "chess",
  "church",
  "circle",
  "clipboard",
  "clock",
  "cloud",
  "coffee",
  "cog",
  "coins",
  "compass",
  "cookie",
  "couch",
  "credit-card",
  "crown",
  "cube",
  "cut",
  "database",
  "desktop",
  "dice",
  "dog",
  "door-closed",
  "download",
  "drum",
  "dumbbell",
  "egg",
  "envelope",
  "eye",
  "fan",
  "faucet",
  "feather",
  "file",
  "film",
  "fire",
  "fish",
  "flag",
  "flask",
  "folder",
  "football-ball",
  "frog",
  "futbol",
  "gamepad",
  "gas-pump",
  "gift",
  "gifts",
  "glass-cheers",
  "glass-martini",
  "glasses",
  "globe",
  "graduation-cap",
  "guitar",
  "hamburger",
  "hammer",
  "hand-holding-heart",
  "handshake",
  "hat-wizard",
  "headphones",
  "heart",
  "heartbeat",
  "helicopter",
  "hiking",
  "hockey-puck",
  "home",
  "horse",
  "hospital",
  "hotdog",
  "hourglass",
  "ice-cream",
  "id-card",
  "image",
  "infinity",
  "info-circle",
  "key",
  "keyboard",
  "kiwi-bird",
  "laptop",
  "leaf",
  "lemon",
  "lightbulb",
  "link",
  "list",
  "lock",
  "magic",
  "magnet",
  "mail-bulk",
  "map",
  "map-marked",
  "marker",
  "medal",
  "briefcase-medical",
  "microphone",
  "money-bill",
  "moon",
  "motorcycle",
  "mountain",
  "mouse",
  "mug-hot",
  "music",
  "newspaper",
  "palette",
  "paper-plane",
  "paperclip",
  "paw",
  "pen",
  "pencil-alt",
  "phone",
  "pizza-slice",
  "plane",
  "plug",
  "plus-circle",
  "power-off",
  "print",
  "puzzle-piece",
  "question-circle",
  "rainbow",
  "recycle",
  "ribbon",
  "ring",
  "road",
  "robot",
  "rocket",
  "ruler",
  "running",
  "save",
  "school",
  "cut",
  "screwdriver",
  "search",
  "seedling",
  "shapes",
  "share",
  "shield-alt",
  "shoe-prints",
  "shopping-bag",
  "shopping-basket",
  "shopping-cart",
  "shower",
  "sign",
  "sitemap",
  "skiing",
  "skull",
  "smile",
  "snowflake",
  "soap",
  "socks",
  "solar-panel",
  "spa",
  "space-shuttle",
  "square",
  "stamp",
  "star",
  "stop-circle",
  "stopwatch",
  "store",
  "subway",
  "suitcase",
  "sun",
  "swimmer",
  "syringe",
  "table",
  "tablet-alt",
  "tachometer-alt",
  "tag",
  "tape",
  "taxi",
  "thermometer",
  "thumbs-up",
  "ticket-alt",
  "toilet",
  "toolbox",
  "tooth",
  "tractor",
  "train",
  "trash",
  "tree",
  "trophy",
  "truck",
  "tshirt",
  "tv",
  "umbrella",
  "university",
  "unlock",
  "upload",
  "user",
  "users",
  "utensils",
  "video",
  "volleyball-ball",
  "wallet",
  "warehouse",
  "clock",
  "water",
  "weight",
  "wheelchair",
  "wifi",
  "wind",
  "wine-glass",
  "wrench",
];

export const IconSelectorModal: React.FC<IconSelectorModalProps> = ({
  visible,
  onClose,
  onSelectIcon,
  selectedIconFamily,
  selectedIcon,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<
    "Ionicons" | "MaterialCommunityIcons" | "FontAwesome5"
  >("MaterialCommunityIcons");

  const filteredIcons = useMemo(() => {
    const iconList =
      activeTab === "Ionicons"
        ? IONICONS
        : activeTab === "FontAwesome5"
        ? FONTAWESOME5_ICONS
        : MATERIAL_COMMUNITY_ICONS;

    if (!searchQuery.trim()) return iconList;

    return iconList.filter((icon) =>
      icon.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [activeTab, searchQuery]);

  const renderIcon = useCallback(
    (iconName: string) => {
      const isSelected =
        selectedIconFamily === activeTab && selectedIcon === iconName;

      return (
        <TouchableOpacity
          key={iconName}
          style={[styles.iconItem, isSelected && styles.iconItemSelected]}
          onPress={() => {
            onSelectIcon(activeTab, iconName);
            onClose();
          }}
        >
          {activeTab === "Ionicons" && (
            <Ionicons
              name={iconName as any}
              size={28}
              color={isSelected ? "#3498DB" : "#666"}
            />
          )}
          {activeTab === "MaterialCommunityIcons" && (
            <MaterialCommunityIcons
              name={iconName as any}
              size={28}
              color={isSelected ? "#3498DB" : "#666"}
            />
          )}
          {activeTab === "FontAwesome5" && (
            <FontAwesome5
              name={iconName as any}
              size={24}
              color={isSelected ? "#3498DB" : "#666"}
            />
          )}
          <Text
            style={[styles.iconName, isSelected && styles.iconNameSelected]}
            numberOfLines={2}
          >
            {iconName}
          </Text>
        </TouchableOpacity>
      );
    },
    [activeTab, selectedIconFamily, selectedIcon, onSelectIcon, onClose]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {}
        <View style={styles.header}>
          <Text style={styles.title}>Selecionar Ícone</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color="#333" />
          </TouchableOpacity>
        </View>

        {}
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color="#666"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar ícone..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#999"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>

        {}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === "MaterialCommunityIcons" && styles.tabActive,
            ]}
            onPress={() => setActiveTab("MaterialCommunityIcons")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "MaterialCommunityIcons" && styles.tabTextActive,
              ]}
            >
              Material
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "Ionicons" && styles.tabActive]}
            onPress={() => setActiveTab("Ionicons")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "Ionicons" && styles.tabTextActive,
              ]}
            >
              Ionicons
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === "FontAwesome5" && styles.tabActive,
            ]}
            onPress={() => setActiveTab("FontAwesome5")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "FontAwesome5" && styles.tabTextActive,
              ]}
            >
              FontAwesome
            </Text>
          </TouchableOpacity>
        </View>

        {}
        <FlatList
          data={filteredIcons}
          renderItem={({ item }) => renderIcon(item)}
          keyExtractor={(item) => item}
          numColumns={4}
          contentContainerStyle={styles.iconsGrid}
          initialNumToRender={20}
          maxToRenderPerBatch={20}
          windowSize={5}
          removeClippedSubviews={true}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="search" size={48} color="#CCC" />
              <Text style={styles.emptyText}>Nenhum ícone encontrado</Text>
            </View>
          }
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#333",
  },
  closeButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    margin: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  tabsContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#F5F5F5",
  },
  tabActive: {
    backgroundColor: "#3498DB",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  tabTextActive: {
    color: "#FFF",
  },
  iconsGrid: {
    paddingHorizontal: 10,
    paddingBottom: 24,
  },
  iconItem: {
    width: width / 4 - 20,
    aspectRatio: 1,
    margin: 5,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#F9F9F9",
    borderWidth: 2,
    borderColor: "transparent",
  },
  iconItemSelected: {
    backgroundColor: "#E3F2FD",
    borderColor: "#3498DB",
  },
  iconName: {
    fontSize: 9,
    color: "#666",
    marginTop: 4,
    textAlign: "center",
  },
  iconNameSelected: {
    color: "#3498DB",
    fontWeight: "600",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 80,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 12,
  },
});
