import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import PhoneInput from '@/components/ui/PhoneInput';
import { Loader2, UserPlus, AlertTriangle } from 'lucide-react';
import { findCustomerDuplicate } from '@/lib/customers';

export default function CustomerForm({ open, onClose, onSave, editingCustomer, business, customers = [] }) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(() => editingCustomer ? {
    name: editingCustomer.name || '',
    phone: editingCustomer.phone || '',
    whatsapp: editingCustomer.whatsapp || '',
    telegram: editingCustomer.telegram || '',
    email: editingCustomer.email || '',
    address: editingCustomer.address || '',
    use_phone_for_all: editingCustomer.use_phone_for_all !== false,
    debt_limit: editingCustomer.debt_limit || '',
    notes: editingCustomer.notes || ''
  } : {
    name: '', phone: '', whatsapp: '', telegram: '', email: '', address: '',
    use_phone_for_all: true, debt_limit: '', notes: ''
  });

  // Reset form when dialog opens with different customer
  React.useEffect(() => {
    if (open) {
      if (editingCustomer) {
        setFormData({
          name: editingCustomer.name || '',
          phone: editingCustomer.phone || '',
          whatsapp: editingCustomer.whatsapp || '',
          telegram: editingCustomer.telegram || '',
          email: editingCustomer.email || '',
          address: editingCustomer.address || '',
          use_phone_for_all: editingCustomer.use_phone_for_all !== false,
          debt_limit: editingCustomer.debt_limit || '',
          notes: editingCustomer.notes || ''
        });
      } else {
        setFormData({
          name: '', phone: '', whatsapp: '', telegram: '', email: '', address: '',
          use_phone_for_all: true, debt_limit: '', notes: ''
        });
      }
    }
  }, [open, editingCustomer]);

  // Дубликат: клиент с таким именем и фамилией или телефоном уже есть в системе
  const duplicate = React.useMemo(() => {
    if (editingCustomer) return null;
    const name = (formData.name || '').trim();
    const phone = (formData.phone || '').trim();
    if (name.length < 3 && phone.replace(/\D/g, '').length < 7) return null;
    return findCustomerDuplicate({ name, phone }, customers);
  }, [formData.name, formData.phone, customers, editingCustomer]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        ...formData,
        debt_limit: formData.debt_limit ? parseFloat(formData.debt_limit) : null
      });
      onClose();
    } catch (error) {
      console.error('Error saving customer:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            {editingCustomer ? 'Редактировать клиента' : 'Добавить клиента'}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-3.5 py-2">
          <div>
            <Label className="text-sm font-medium">Имя и фамилия клиента *</Label>
            <Input
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="Иван Иванов"
              className={`mt-1.5 ${duplicate ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
            />
          </div>
          <div>
            <Label className="text-sm font-medium">Телефон *</Label>
            <PhoneInput
              value={formData.phone}
              onChange={phone => setFormData({ ...formData, phone })}
              className={`mt-1.5 ${duplicate ? 'border-red-500' : ''}`}
            />
          </div>

          {duplicate && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border-2 border-red-400">
              <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-red-700 dark:text-red-300">Такой клиент уже есть в системе</p>
                <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
                  {duplicate.name} · {duplicate.phone || '—'}{duplicate.customer_code ? ` · ${duplicate.customer_code}` : ''}
                </p>
                <p className="text-xs text-red-500 mt-0.5">
                  Измените имя или телефон, либо откройте существующего клиента в разделе «Клиенты».
                </p>
              </div>
            </div>
          )}

          {/* Toggle for separate messenger numbers */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.use_phone_for_all}
              onChange={e => setFormData({ ...formData, use_phone_for_all: e.target.checked })}
              className="w-4 h-4 rounded accent-indigo-600"
            />
            <span className="text-xs text-slate-600">Использовать основной телефон для WhatsApp и Telegram</span>
          </label>

          {!formData.use_phone_for_all && (
            <>
              <div>
                <Label className="text-sm font-medium">WhatsApp</Label>
                <PhoneInput
                  value={formData.whatsapp}
                  onChange={whatsapp => setFormData({ ...formData, whatsapp })}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Telegram</Label>
                <PhoneInput
                  value={formData.telegram}
                  onChange={telegram => setFormData({ ...formData, telegram })}
                  className="mt-1.5"
                />
              </div>
            </>
          )}

          <div>
            <Label className="text-sm font-medium">Email</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="text-sm font-medium">Адрес</Label>
            <Input
              value={formData.address}
              onChange={e => setFormData({ ...formData, address: e.target.value })}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="text-sm font-medium">Лимит долга (сомони)</Label>
            <Input
              type="text"
              inputMode="decimal"
              value={formData.debt_limit}
              onChange={e => setFormData({ ...formData, debt_limit: e.target.value.replace(/[^0-9.]/g, '') })}
              placeholder="Не ограничен"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="text-sm font-medium">Примечание о клиенте</Label>
            <Textarea
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Кто это? Чем занимается? Регулярный покупатель? и т.д."
              rows={3}
              className="mt-1.5 resize-none"
            />
            <p className="text-xs text-slate-400 mt-1">Поможет владельцу понять кто этот клиент</p>
          </div>
        </div>
        {saving ? (
          <div className="flex items-center justify-center gap-3 py-4 px-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl text-indigo-700 dark:text-indigo-300 mt-2">
            <div className="w-5 h-5 border-2 border-indigo-300 border-t-indigo-600 rounded-full animate-spin flex-shrink-0" />
            <span className="text-sm font-medium">Идёт загрузка, подождите — данные вводятся в систему…</span>
          </div>
        ) : (
        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <Button variant="outline" onClick={onClose}>Отмена</Button>
          {!duplicate && (
            <Button
              onClick={handleSave}
              disabled={!formData.name || !formData.phone}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {editingCustomer ? 'Сохранить' : 'Добавить'}
            </Button>
          )}
        </div>
        )}
      </DialogContent>
    </Dialog>
  );
}