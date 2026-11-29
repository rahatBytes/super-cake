"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { confirmDialog } from "@/lib/confirm";
import { deleteOrderAction } from "@/lib/actions/admin";

/** Permanently delete an order (with confirm) from the order detail page. */
export function OrderDeleteButton({ orderId, orderNo }: { orderId: string; orderNo: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function remove() {
    if (pending) return;
    const ok = await confirmDialog({
      title: `অর্ডার ${orderNo} মুছে ফেলবেন?`,
      text: "অর্ডার, এর পেমেন্ট ও স্ট্যাটাস হিস্ট্রি স্থায়ীভাবে মুছে যাবে — ফেরানো যাবে না।",
      confirmText: "মুছে ফেলুন",
    });
    if (!ok) return;

    startTransition(async () => {
      const toastId = toast.loading(`অর্ডার ${orderNo} মুছে ফেলা হচ্ছে...`);
      const res = await deleteOrderAction(orderId);
      if (res.error) {
        toast.update(toastId, {
          render: res.error,
          type: "error",
          isLoading: false,
          autoClose: 3500,
        });
        return;
      }
      toast.update(toastId, {
        render: res.success ?? "অর্ডার মুছে ফেলা হয়েছে",
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
      router.push("/admin/orders");
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={pending}
      className="btn btn-ghost btn-sm text-danger"
      aria-label={`অর্ডার ${orderNo} মুছে ফেলুন`}
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
      ) : (
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
      )}
      মুছুন
    </button>
  );
}
