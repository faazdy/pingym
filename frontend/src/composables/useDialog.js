import { ref } from "vue";

/** Diálogo abierto en una pantalla: su nombre y el elemento sobre el que actúa. */
export function useDialog() {
  const dialog = ref(null);
  const dialogItem = ref(null);

  const openDialog = (name, item = null) => {
    dialogItem.value = item;
    dialog.value = name;
  };
  const closeDialog = () => (dialog.value = null);

  return { dialog, dialogItem, openDialog, closeDialog };
}
