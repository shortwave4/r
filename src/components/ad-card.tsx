'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Megaphone } from 'lucide-react';

export function AdCard() {
  return (
    <div className="relative h-full w-full bg-gray-900 flex items-center justify-center snap-start p-4">
      <Card className="w-full max-w-md text-center bg-white/10 text-white border-primary">
        <CardHeader>
          <div className="flex items-center justify-center gap-2 text-primary">
             <Megaphone className="h-6 w-6" />
             <CardTitle>Advertisement</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-48 bg-white/20 rounded-md flex items-center justify-center">
            <p className="text-white/70">Your ad content here</p>
          </div>
          <p className="text-sm text-white/80">
            This is a placeholder for an ad. Integrate your ad network's SDK here to display real ads.
          </p>
          <Button variant="secondary" className="w-full">
            Learn More
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
