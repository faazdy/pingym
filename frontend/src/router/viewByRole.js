import { defineAsyncComponent, h } from "vue";
import { useAuthStore } from "../stores/auth.store";

/** Misma URL, una pantalla para el cliente y otra para el staff. */
export const viewByRole = ({ client, staff }) => {
  const ClientView = defineAsyncComponent(client);
  const StaffView = defineAsyncComponent(staff);

  return {
    setup() {
      // Se decide al entrar: al cerrar sesión no debe aparecer la otra vista
      const View = useAuthStore().isClient ? ClientView : StaffView;
      return () => h(View);
    },
  };
};
