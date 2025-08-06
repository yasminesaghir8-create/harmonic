import { useQuery } from "@tanstack/react-query";

interface HalalScreeningPanelProps {
  screenings: any[];
}

export default function HalalScreeningPanel({ screenings }: HalalScreeningPanelProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'halal': return 'bg-success/10 border-success/30 text-success';
      case 'haram': return 'bg-error/10 border-error/30 text-error';
      case 'uncertain': return 'bg-warning/10 border-warning/30 text-warning';
      default: return 'bg-muted/10 border-muted/30 text-muted';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'halal': return 'fas fa-check-circle';
      case 'haram': return 'fas fa-times-circle';
      case 'uncertain': return 'fas fa-question-circle';
      default: return 'fas fa-exclamation-circle';
    }
  };

  const displayScreenings = screenings.slice(0, 5); // Show only top 5

  return (
    <div className="bg-secondary border border-border rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">Halal/Haram Screening</h3>
        <i className="fas fa-mosque text-accent-blue"></i>
      </div>
      
      <div className="space-y-3">
        {displayScreenings.length > 0 ? (
          displayScreenings.map((screening) => (
            <div 
              key={screening.symbol}
              className={`flex items-center justify-between p-3 border rounded-lg ${getStatusColor(screening.status)}`}
            >
              <div>
                <span className="font-medium">{screening.symbol}</span>
                <div className="text-xs text-muted">{screening.name}</div>
              </div>
              <div className="flex items-center">
                <span className="text-sm font-medium mr-2 uppercase">
                  {screening.status}
                </span>
                <i className={getStatusIcon(screening.status)}></i>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center text-muted py-4">
            <i className="fas fa-mosque text-2xl mb-2"></i>
            <p>Loading screening results...</p>
          </div>
        )}
        
        <div className="mt-4 p-3 bg-primary border border-border rounded-lg">
          <div className="text-xs text-muted mb-1">AI Analysis Updated:</div>
          <div className="text-sm">
            {screenings.length > 0 ? 
              new Date(screenings[0]?.lastUpdated || Date.now()).toLocaleString() : 
              'Not available'
            }
          </div>
        </div>
      </div>
      
      {screenings.length > 5 && (
        <button className="w-full mt-4 text-accent-blue hover:text-accent-blue/80 text-sm font-medium transition-colors">
          View All Screening Results <i className="fas fa-arrow-right ml-1"></i>
        </button>
      )}
    </div>
  );
}
