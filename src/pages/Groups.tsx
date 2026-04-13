import { useState, useEffect } from "react";
import { groupApi, permissionApi, Group, Permission } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Shield, Settings2, Trash2, Loader2, Lock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { motion, AnimatePresence } from "framer-motion";

function DeleteConfirmDialog({ open, groupName, onConfirm, onCancel }: any) {
  return (
    <Dialog open={open} onOpenChange={onCancel}>
      <DialogContent className="sm:max-w-sm p-0 border-none rounded-[2.5rem] overflow-hidden shadow-2xl">
        <div className="p-8 flex flex-col items-center text-center gap-4" dir="rtl">
          <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-rose-500" />
          </div>
          <h2 className="text-xl font-black text-slate-800">تأكيد الحذف</h2>
          <p className="text-sm text-slate-500 font-medium">حذف مجموعة <span className="text-rose-500 underline">"{groupName}"</span>؟</p>
          <div className="flex gap-3 w-full">
            <Button onClick={onConfirm} className="flex-1 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black">نعم، احذف</Button>
            <Button onClick={onCancel} variant="ghost" className="flex-1 rounded-2xl text-slate-500 font-bold">إلغاء</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Groups() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Group | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, groupId: 0, groupName: "" });
  const [form, setForm] = useState({ groupName: "", groupLevel: "0", permissionIds: [] as string[] });

  const { toast } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [g, p] = await Promise.all([groupApi.getAll(), permissionApi.getAll()]);
      setGroups(Array.isArray(g) ? g : []);
      setPermissions(Array.isArray(p) ? p : []);
    } catch (err: any) {
      toast({ title: "خطأ", description: "فشل جلب البيانات", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const openEdit = (group: Group) => {
    setEditing(group);
    let currentIds: string[] = group.permissionIds ? group.permissionIds.map(String) : 
      permissions.filter(p => group.permissions?.includes(p.permissionName)).map(p => String(p.permissionId));
    
    setForm({ groupName: group.groupName, groupLevel: String(group.groupLevel || "0"), permissionIds: currentIds });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, groupLevel: String(form.groupLevel) };
      if (editing) await groupApi.update({ ...payload, groupId: editing.groupId });
      else await groupApi.create(payload);
      
      toast({ description: <div className="flex items-center gap-2" dir="rtl"><CheckCircle2 className="text-emerald-500"/> تمت العملية بنجاح</div> });
      fetchData();
      setDialogOpen(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message || "فشل الإجراء";
      toast({ title: "خطأ", description: msg, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await groupApi.delete(deleteDialog.groupId);
      toast({ description: "تم الحذف بنجاح" });
      fetchData();
    } catch (err) { toast({ title: "خطأ", description: "فشل الحذف", variant: "destructive" }); }
    finally { setDeleteDialog({ open: false, groupId: 0, groupName: "" }); }
  };

  return (
    <div className="p-6 space-y-8" dir="rtl">
      <DeleteConfirmDialog {...deleteDialog} onConfirm={handleDelete} onCancel={() => setDeleteDialog({ open: false, groupId: 0, groupName: "" })} />
      
      <div className="flex justify-between items-center bg-white p-6 rounded-3xl border shadow-sm">
        <h1 className="text-2xl font-black text-slate-800">إدارة المجموعات</h1>
        <Button onClick={() => { setEditing(null); setForm({ groupName: "", groupLevel: "0", permissionIds: [] }); setDialogOpen(true); }} className="rounded-xl bg-indigo-600 font-bold text-white"><Plus className="ml-2"/> إضافة مجموعة</Button>
      </div>

      {loading ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-indigo-500 w-10 h-10" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map(group => (
            <motion.div layout key={group.groupId} className="bg-white border rounded-[2rem] p-6 hover:shadow-lg transition-all">
              <div className="flex justify-between mb-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><Shield size={24}/></div>
                <Badge variant="outline" className="rounded-full">Lvl {group.groupLevel}</Badge>
              </div>
              <h3 className="text-xl font-black mb-1">{group.groupName}</h3>
              <p className="text-xs text-slate-400 mb-6">{group.permissions?.length || 0} صلاحيات</p>
              <div className="flex gap-2">
                <Button onClick={() => openEdit(group)} className="flex-1 rounded-xl bg-slate-50 text-indigo-600 hover:bg-indigo-50 font-bold shadow-none border-none">تعديل</Button>
                {group.groupName !== "SuperAdmin" && (
                  <Button onClick={() => setDeleteDialog({ open: true, groupId: group.groupId, groupName: group.groupName })} variant="ghost" className="rounded-xl text-rose-500 bg-rose-50 hover:bg-rose-100"><Trash2 size={18}/></Button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg rounded-[2rem]">
          <DialogHeader><DialogTitle className="text-right font-black">{editing ? "تعديل" : "إضافة"} مجموعة</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4" dir="rtl">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>الاسم</Label><Input value={form.groupName} onChange={e => setForm({...form, groupName: e.target.value})} className="rounded-xl bg-slate-50" /></div>
              <div className="space-y-2"><Label>المستوى</Label><Input value={form.groupLevel} onChange={e => setForm({...form, groupLevel: e.target.value})} className="rounded-xl bg-slate-50" /></div>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
              <Label>الصلاحيات</Label>
              {permissions.map(p => (
                <div key={p.permissionId} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-2 cursor-pointer" onClick={() => {
                  const ids = form.permissionIds.includes(String(p.permissionId)) ? form.permissionIds.filter(id => id !== String(p.permissionId)) : [...form.permissionIds, String(p.permissionId)];
                  setForm({...form, permissionIds: ids});
                }}>
                  <Checkbox checked={form.permissionIds.includes(String(p.permissionId))} />
                  <span className="text-sm font-bold">{p.displayName}</span>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter className="flex-row-reverse gap-2">
            <Button onClick={handleSave} disabled={saving} className="flex-1 bg-indigo-600 text-white rounded-xl font-bold">{saving ? <Loader2 className="animate-spin" /> : "حفظ"}</Button>
            <Button onClick={() => setDialogOpen(false)} variant="ghost" className="rounded-xl">إلغاء</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}