export default function DeviceNotSupported() {
  return (
    <div className="min-h-screen flex items-center justify-center text-center p-4">
      <div>
        <h1 className="text-3xl font-semibold text-red-500 mb-2">Device Not Supported</h1>
        <p className="text-gray-700">This test can only be taken on a desktop/laptop device. Please switch to a desktop to continue.</p>
      </div>
    </div>
  );
}