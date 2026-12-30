import { useToast } from 'primevue/usetoast'
export function useNotice() {
  const toast = useToast()
  return (message: string) => toast.add({ severity: 'error', summary: message, life: 7000 })
}
