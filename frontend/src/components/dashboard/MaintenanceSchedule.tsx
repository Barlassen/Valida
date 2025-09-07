import { motion } from 'framer-motion';
import { Calendar, Clock, Wrench, CheckCircle } from 'lucide-react';

interface MaintenanceScheduleProps {
  schedule?: Array<{
    id: string;
    validator: string;
    start: string;
    end: string;
    reason: string;
  }>;
}

export function MaintenanceSchedule({ schedule }: MaintenanceScheduleProps) {
  if (!schedule) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-3/4"></div>
          </div>
        </div>
      </div>
    );
  }

  const getStatus = (start: string, end: string) => {
    const now = new Date();
    const startTime = new Date(start);
    const endTime = new Date(end);

    if (now < startTime) {
      return { status: 'scheduled', color: 'text-blue-600 bg-blue-100' };
    } else if (now >= startTime && now <= endTime) {
      return { status: 'active', color: 'text-yellow-600 bg-yellow-100' };
    } else {
      return { status: 'completed', color: 'text-green-600 bg-green-100' };
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'scheduled':
        return <Calendar className="h-4 w-4" />;
      case 'active':
        return <Wrench className="h-4 w-4" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const upcomingMaintenance = schedule.filter(item => {
    const startTime = new Date(item.start);
    return startTime > new Date();
  });

  const activeMaintenance = schedule.filter(item => {
    const now = new Date();
    const startTime = new Date(item.start);
    const endTime = new Date(item.end);
    return now >= startTime && now <= endTime;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm p-6 border border-gray-200"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Calendar className="h-6 w-6 text-purple-600 mr-3" />
          <h2 className="text-lg font-semibold text-gray-900">Maintenance Schedule</h2>
        </div>
        <div className="flex items-center space-x-2">
          {activeMaintenance.length > 0 && (
            <div className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
              {activeMaintenance.length} Active
            </div>
          )}
          {upcomingMaintenance.length > 0 && (
            <div className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
              {upcomingMaintenance.length} Upcoming
            </div>
          )}
        </div>
      </div>

      {schedule.length === 0 ? (
        <div className="text-center py-8">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No maintenance scheduled</p>
          <p className="text-sm text-gray-400 mt-1">All validators are operational</p>
        </div>
      ) : (
        <div className="space-y-4">
          {schedule.slice(0, 5).map((item, index) => {
            const statusInfo = getStatus(item.start, item.end);
            const startTime = new Date(item.start);
            const endTime = new Date(item.end);
            const duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60)); // hours

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(statusInfo.status)}
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        Validator {item.validator.slice(0, 6)}...{item.validator.slice(-4)}
                      </div>
                      <div className="text-xs text-gray-500">{item.reason}</div>
                    </div>
                  </div>
                  <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
                    {statusInfo.status.charAt(0).toUpperCase() + statusInfo.status.slice(1)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-gray-500">Start Time</div>
                    <div className="font-medium text-gray-900">
                      {startTime.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500">Duration</div>
                    <div className="font-medium text-gray-900">
                      {duration} hour{duration !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>

                {statusInfo.status === 'active' && (
                  <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                    <Clock className="h-3 w-3 inline mr-1" />
                    Maintenance in progress
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {schedule.length > 5 && (
        <div className="mt-4 text-center">
          <button className="text-sm text-blue-600 hover:text-blue-800 font-medium">
            View {schedule.length - 5} more maintenance windows
          </button>
        </div>
      )}

      {/* Summary Statistics */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="text-center">
            <div className="text-gray-500">Total</div>
            <div className="font-semibold text-gray-900">{schedule.length}</div>
          </div>
          <div className="text-center">
            <div className="text-gray-500">Active</div>
            <div className="font-semibold text-gray-900">{activeMaintenance.length}</div>
          </div>
          <div className="text-center">
            <div className="text-gray-500">Upcoming</div>
            <div className="font-semibold text-gray-900">{upcomingMaintenance.length}</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
