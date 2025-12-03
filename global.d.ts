import { SelectedProduct } from "./utils/productsData";

declare global {
  var onProductsSelected: ((products: SelectedProduct[]) => void) | undefined;
}

export {};
