import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShieldCheck, Trash2, UserPlus, Crown } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

/* Администраторы платформы: владелец может добавить почту человека,
   который тоже увидит админ-панель со всеми бизнесами, и снять доступ. */
export default function PlatformAdminsPanel() {
  const { toast } = useToast();
  const [admins, setAdmins] = useState([]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const call = (payload) => base44.functions.invoke('managePlatformAdmins', payload).then(r => r.data);

  const load = async () => {
    try {
      const data = await call({ action: 'list' });
      setAdmins(data.admins || []);
    } catch (_) {
      setAdmins([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    const value = email.trim();
    if (!value || !value.includes('@')) {
      toast({ title: 'Укажите почту', description: 'Например: name@mail.com', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const data = await call({ action: 'grant', email: value });
      if (data.ok) {
        setEmail('');
        await load();
        toast({ title: 'Админка выдана', description: `${value} теперь видит все бизнесы.` });
      } else {
        toast({ title: 'Нужен вход в приложение', description: data.message, variant: 'destructive' });
      }
    } catch (e) {
      toast({ title: 'Не удалось выдать доступ', description: e?.response?.data?.error || e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (admin) => {
    if (!window.confirm(`Снять админку с ${admin.email}?`)) return;
    setSaving(true);
    try {
      await call({ action: 'revoke', email: admin.email });
      await load();
      toast({ title: 'Доступ снят', description: admin.email });
    } catch (e) {
      toast({ title: 'Не удалось снять доступ', description: e?.response?.data?.error || e.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
      <div className="flex items-center gap-2 mb-1">
        <ShieldCheck className="w-5 h-5 text-indigo-600" />
        <h3 className="font-semibold text-slate-900">Администраторы платформы</h3>
      </div>
      <p className="text-sm text-slate-500 mb-4">
        Эти люди видят админ-панель со всеми бизнесами, сотрудниками, продажами и подписками.
      </p>

      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <Input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
          placeholder="Почта человека, которому нужна админка"
          type="email"
          className="sm:max-w-sm"
        />
        <Button onClick={handleAdd} disabled={saving} className="gap-1.5">
          <UserPlus className="w-4 h-4" /> Добавить
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Загрузка...</p>
      ) : (
        <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
          {admins.map((admin) => (
            <div key={admin.id || admin.email} className="flex items-center gap-3 px-4 py-3">
              <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                {admin.owner ? <Crown className="w-4 h-4 text-amber-500" /> : <ShieldCheck className="w-4 h-4 text-indigo-600" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {admin.full_name || admin.email}
                  {admin.is_me && <span className="ml-2 text-xs text-slate-400">(вы)</span>}
                </p>
                <p className="text-xs text-slate-500 truncate">{admin.email}</p>
              </div>
              {admin.owner ? (
                <span className="text-xs px-2 py-1 rounded-lg bg-amber-100 text-amber-700 font-medium">Владелец</span>
              ) : admin.is_me ? null : (
                <Button variant="ghost" size="icon" disabled={saving} onClick={() => handleRemove(admin)} title="Снять админку">
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              )}
            </div>
          ))}
          {admins.length === 0 && <p className="px-4 py-4 text-sm text-slate-400">Список пуст</p>}
        </div>
      )}
    </div>
  );
}