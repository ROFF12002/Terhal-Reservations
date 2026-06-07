import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getAuditLogs, clearAuditLogs } from '@/lib/storage';
import { AuditLog } from '@/lib/types';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PasswordPromptDialog } from '@/components/PasswordPromptDialog';

const AuditLogSection = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);

  useEffect(() => {
    setLogs(getAuditLogs());
  }, []);

  const handleClearLogsClick = () => {
    setShowPasswordDialog(true);
  };

  const handleConfirmClear = () => {
    clearAuditLogs();
    setLogs([]);
    toast.success('تم حذف جميع السجلات بنجاح');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-3xl font-bold text-primary">سجل النشاط (Audit Log)</h2>
        <Button variant="destructive" onClick={handleClearLogsClick} className="flex items-center gap-2">
          <Trash2 className="w-4 h-4" />
          تنظيف السجل
        </Button>
      </div>

      <PasswordPromptDialog 
        open={showPasswordDialog}
        onOpenChange={setShowPasswordDialog}
        onSuccess={handleConfirmClear}
        title="حذف سجل النشاط"
        description="هل أنت متأكد من رغبتك في حذف جميع سجلات النشاط؟ لا يمكن التراجع عن هذا الإجراء. يرجى إدخال كلمة سر المدير للمتابعة."
      />

      <Card>
        <CardHeader>
          <CardTitle>تتبع الحركات والتعديلات داخل النظام</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-[180px]">التاريخ والوقت</TableHead>
                  <TableHead>المستخدم</TableHead>
                  <TableHead>نوع الحركة</TableHead>
                  <TableHead>القسم</TableHead>
                  <TableHead className="w-[40%]">التفاصيل</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      لا يوجد أي نشاط مسجل حالياً
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('ar-SA')}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                          {log.userRole}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                          log.action === 'إضافة' ? 'bg-green-100 text-green-800' :
                          log.action === 'حذف' ? 'bg-red-100 text-red-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {log.action}
                        </span>
                      </TableCell>
                      <TableCell>{log.entityType}</TableCell>
                      <TableCell>{log.details}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditLogSection;
