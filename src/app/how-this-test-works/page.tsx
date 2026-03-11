// export default function HowThisTestWorks() {
//   return (
//     <div className="max-w-3xl mx-auto p-6 space-y-4">
//       <h1 className="text-3xl font-bold text-blue-700">How This Test Works</h1>
//       <p>This platform helps students take secure online tests. Please follow these rules:</p>
//       <ul className="list-disc pl-5 text-gray-800 space-y-1">
//         <li>Use only a desktop/laptop device.</li>
//         <li>Do not switch tabs or open other windows.</li>
//         <li>Do not refresh the page or try to copy content.</li>
//         <li>Auto-submit will be triggered after 3 rule violations.</li>
//         <li>Answers are auto-saved in real-time.</li>
//         <li>Timer is strict and test ends when it runs out.</li>
//       </ul>
//       <p>Please read the instructions carefully before starting the test.</p>
//     </div>
//   );
// }
import { Monitor, Eye, RefreshCcw, AlertTriangle, Save, Clock } from "lucide-react";

export default function HowThisTestWorks() {
  const rules = [
    {
      icon: Monitor,
      text: "Use only a desktop/laptop device.",
    },
    {
      icon: Eye,
      text: "Do not switch tabs or open other windows.",
    },
    {
      icon: RefreshCcw,
      text: "Do not refresh the page or try to copy content.",
    },
    {
      icon: AlertTriangle,
      text: "Auto-submit will be triggered after 3 rule violations.",
    },
    {
      icon: Save,
      text: "Answers are auto-saved in real-time.",
    },
    {
      icon: Clock,
      text: "Timer is strict and test ends when it runs out.",
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:py-12 ">
      <div className="w-full max-w-2xl shadow-lg shadow-blue-500/20 ">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 md:p-10">
          <div className="space-y-6">
            {/* Header */}
            <div className="text-center space-y-2 ">
              <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900">
                How This Test Works
              </h1>
              <p className="text-gray-600 text-sm sm:text-base">
                This platform helps students take secure online tests. Please follow these rules:
              </p>
            </div>

            {/* Rules List */}
            <div className="space-y-3 pt-2">
              {rules.map((rule, index) => {
                const Icon = rule.icon;
                return (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      <Icon className="w-5 h-5 text-blue-600" />
                    </div>
                    <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
                      {rule.text}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Footer Note */}
            <div className="pt-4 border-t border-gray-100">
              <p className="text-center text-gray-600 text-sm">
                Please read the instructions carefully before starting the test.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}