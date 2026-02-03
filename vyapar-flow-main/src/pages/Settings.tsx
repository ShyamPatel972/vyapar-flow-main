import { MainLayout } from '@/components/layout/MainLayout';
import { Settings as SettingsIcon, Building, Bell, Database, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export default function Settings() {
  return (
    <MainLayout 
      title="Settings" 
      subtitle="Configure your VyaparFlow preferences"
    >
      <div className="max-w-2xl space-y-6">
        {/* Business Info */}
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Building className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Business Information</h3>
              <p className="text-sm text-muted-foreground">Your business details for invoices</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bizName">Business Name</Label>
              <Input id="bizName" placeholder="Your Business Name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" placeholder="9876543210" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gst">GST Number</Label>
                <Input id="gst" placeholder="Optional" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" placeholder="Business address" />
            </div>
            <Button>Save Changes</Button>
          </div>
        </div>

        {/* Notifications */}
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
              <Bell className="h-5 w-5 text-warning" />
            </div>
            <div>
              <h3 className="font-semibold">Notifications</h3>
              <p className="text-sm text-muted-foreground">Configure alert preferences</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Low Stock Alerts</p>
                <p className="text-xs text-muted-foreground">Get notified when items are running low</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Overdue Payment Reminders</p>
                <p className="text-xs text-muted-foreground">Alerts for payments overdue by 30+ days</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Daily Summary</p>
                <p className="text-xs text-muted-foreground">End of day sales summary</p>
              </div>
              <Switch />
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Database className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold">Data Management</h3>
              <p className="text-sm text-muted-foreground">Export and backup your data</p>
            </div>
          </div>
          <div className="space-y-3">
            <Button variant="outline" className="w-full justify-start">
              Export Bills to CSV
            </Button>
            <Button variant="outline" className="w-full justify-start">
              Export Clients to CSV
            </Button>
            <Button variant="outline" className="w-full justify-start">
              Export Stock to CSV
            </Button>
          </div>
        </div>

        {/* About */}
        <div className="metric-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <SettingsIcon className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold">About VyaparFlow</h3>
              <p className="text-sm text-muted-foreground">Version 1.0.0</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            VyaparFlow is a comprehensive business management solution designed for small and medium businesses in India. 
            Simplify your billing, track inventory, and manage client payments all in one place.
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
