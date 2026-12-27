import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  CreditCard, 
  Smartphone, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Sparkles, 
  QrCode, 
  ArrowRight, 
  Plane, 
  Bus, 
  Ship, 
  Car, 
  Ticket, 
  Printer, 
  Download, 
  RefreshCw,
  Plus,
  Trash2,
  BookmarkCheck,
  Check
} from 'lucide-react';
import { TicketOffer, BookingPassenger, ConfirmedBookingRecord, FixedBooking } from '../types/trip';
import { PaymentProcessingLottieAnimation } from './PaymentProcessingLottieAnimation';

interface SecurePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketOffer: TicketOffer | null;
  travelDate?: string;
  defaultTravelerCount?: number;
  currentUserEmail?: string;
  onBookingSuccess: (booking: ConfirmedBookingRecord, asFixedBooking: FixedBooking) => void;
}

export const SecurePaymentModal: React.FC<SecurePaymentModalProps> = ({
  isOpen,
  onClose,
  ticketOffer,
  travelDate = "2026-08-20",
  defaultTravelerCount = 2,
  currentUserEmail = "govardhanreddy242@gmail.com",
  onBookingSuccess
}) => {
  const [step, setStep] = useState<'passengers' | 'payment' | 'processing' | 'confirmed'>('passengers');
  
  // Passenger Form State
  const [passengers, setPassengers] = useState<BookingPassenger[]>([
    {
      name: currentUserEmail ? currentUserEmail.split('@')[0].replace('.', ' ') : "Govardhan Reddy",
      age: 28,
      gender: 'male',
      idType: 'aadhaar',
      idNumber: '4892 1204 8831',
      seatPreference: 'Window'
    }
  ]);
  const [contactEmail, setContactEmail] = useState(currentUserEmail);
  const [contactPhone, setContactPhone] = useState('+91 98450 12890');
  const [includeInsurance, setIncludeInsurance] = useState(true);

  // Payment Form State
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'netbanking' | 'gpay'>('upi');
  const [upiId, setUpiId] = useState(`${currentUserEmail.split('@')[0]}@okaxis`);
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8842');
  const [cardHolder, setCardHolder] = useState('Govardhan Reddy');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvv, setCardCvv] = useState('421');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  // Confirmation Record
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBookingRecord | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !ticketOffer) return null;

  const unitPrice = ticketOffer.priceInr || 1500;
  const count = passengers.length;
  const baseTotal = unitPrice * count;
  const insuranceFee = includeInsurance ? (count * 49) : 0;
  const taxConvenience = Math.round(baseTotal * 0.05);
  const grandTotal = baseTotal + insuranceFee + taxConvenience;

  const handleAddPassenger = () => {
    if (passengers.length >= 6) return;
    setPassengers(prev => [
      ...prev,
      {
        name: `Traveler ${prev.length + 1}`,
        age: 25,
        gender: 'female',
        idType: 'aadhaar',
        idNumber: '7721 9920 3312',
        seatPreference: 'Aisle'
      }
    ]);
  };

  const handleRemovePassenger = (index: number) => {
    if (passengers.length <= 1) return;
    setPassengers(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdatePassenger = (index: number, updates: Partial<BookingPassenger>) => {
    setPassengers(prev => prev.map((p, idx) => idx === index ? { ...p, ...updates } : p));
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail || !contactPhone) {
      setErrorMessage("Please provide valid contact email and mobile phone.");
      return;
    }
    setErrorMessage(null);
    setStep('payment');
  };

  const handleExecutePayment = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    setStep('processing');

    try {
      // Simulate realistic bank TLS & GDS reservation delay so user sees the complete Lottie-style visual feedback
      await Promise.all([
        fetch('/api/tickets/book', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketOffer,
            travelers: passengers,
            travelDate,
            contactEmail,
            contactPhone,
            paymentMethod,
            paymentDetails: {
              cardNumber: paymentMethod === 'card' ? cardNumber : undefined,
              upiId: paymentMethod === 'upi' ? upiId : undefined,
              bank: paymentMethod === 'netbanking' ? selectedBank : undefined
            }
          })
        }).then(res => res.json()),
        new Promise(resolve => setTimeout(resolve, 2600))
      ]).then(([data]) => {
        if (data.success && data.booking) {
          setConfirmedBooking(data.booking);

          // Convert into FixedBooking for itinerary conflict protection
          const bookingType = ticketOffer.type === 'flight' ? 'flight' :
                              ticketOffer.type === 'bus' ? 'bus' : 'activity';

          const asFixedBooking: FixedBooking = {
            id: data.booking.pnr,
            type: bookingType,
            title: `${ticketOffer.operator} (${data.booking.pnr})`,
            date: travelDate || new Date().toISOString().split('T')[0],
            startTime: ticketOffer.departureTime.split(' ')[0] || "09:00",
            endTime: ticketOffer.arrivalTime.split(' ')[0] || "12:00",
            location: ticketOffer.origin,
            details: `Confirmed ticket for ${passengers.length} traveler(s). Code: ${ticketOffer.vehicleOrCode}`
          };

          onBookingSuccess(data.booking, asFixedBooking);
          setStep('confirmed');
        } else {
          throw new Error(data.error || "Payment authorization failed");
        }
      });
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to finalize booking payment.");
      setStep('payment');
    } finally {
      setIsProcessing(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'flight': return Plane;
      case 'bus': return Bus;
      case 'ship': return Ship;
      case 'cab': return Car;
      default: return Ticket;
    }
  };

  const TypeIcon = getTypeIcon(ticketOffer.type);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden my-auto max-h-[90vh] flex flex-col text-slate-800 text-xs">
        
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <TypeIcon className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-white">
                  {step === 'confirmed' ? 'Booking Confirmed!' : 'Secure Ticket Checkout'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" /> 256-bit TLS
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                {ticketOffer.operator} • {ticketOffer.vehicleOrCode}
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          
          {/* Summary Mini Ticket Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                  {ticketOffer.type.toUpperCase()} • {ticketOffer.badge || "Live Verified"}
                </span>
                <h4 className="font-bold text-slate-900 text-xs mt-1">{ticketOffer.title}</h4>
                <p className="text-[10px] text-slate-500">Travel Date: <strong>{travelDate}</strong></p>
              </div>

              <div className="text-right">
                <span className="text-sm font-black text-slate-900 font-mono">
                  ₹{ticketOffer.priceInr.toLocaleString()}
                </span>
                <span className="text-[9px] text-slate-400 block">/ traveler</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-[10px]">
              <div>
                <span className="text-slate-400 block text-[9px]">Departure</span>
                <span className="font-bold text-slate-800">{ticketOffer.departureTime}</span>
              </div>
              <div className="text-center">
                <span className="text-slate-400 block text-[9px]">Duration</span>
                <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                  {ticketOffer.duration}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block text-[9px]">Arrival</span>
                <span className="font-bold text-slate-800">{ticketOffer.arrivalTime}</span>
              </div>
            </div>
          </div>

          {/* STEP 1: PASSENGERS */}
          {step === 'passengers' && (
            <form onSubmit={handleProceedToPayment} className="space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <span>Passenger Details ({passengers.length})</span>
                </h4>
                <button
                  type="button"
                  onClick={handleAddPassenger}
                  className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Traveler</span>
                </button>
              </div>

              {passengers.map((passenger, idx) => (
                <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 shadow-2xs relative">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[11px] text-slate-700">Traveler #{idx + 1}</span>
                    {passengers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePassenger(idx)}
                        className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                        title="Remove passenger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">Full Name (as on ID)</label>
                      <input
                        type="text"
                        required
                        value={passenger.name}
                        onChange={(e) => handleUpdatePassenger(idx, { name: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-indigo-500"
                        placeholder="e.g. Ramesh Kumar"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="text-[10px] text-slate-500 block mb-0.5">Age</label>
                        <input
                          type="number"
                          min="1"
                          max="110"
                          required
                          value={passenger.age}
                          onChange={(e) => handleUpdatePassenger(idx, { age: parseInt(e.target.value) || 25 })}
                          className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-500 block mb-0.5">Gender</label>
                        <select
                          value={passenger.gender}
                          onChange={(e) => handleUpdatePassenger(idx, { gender: e.target.value as any })}
                          className="w-full px-1.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-indigo-500"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">ID Verification</label>
                      <select
                        value={passenger.idType}
                        onChange={(e) => handleUpdatePassenger(idx, { idType: e.target.value as any })}
                        className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-indigo-500"
                      >
                        <option value="aadhaar">Govt Aadhaar</option>
                        <option value="passport">Passport</option>
                        <option value="driving_license">Driving License</option>
                        <option value="voter_id">Voter ID</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 block mb-0.5">Seat Choice</label>
                      <select
                        value={passenger.seatPreference || 'Window'}
                        onChange={(e) => handleUpdatePassenger(idx, { seatPreference: e.target.value })}
                        className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-indigo-500"
                      >
                        <option value="Window">Window Seat</option>
                        <option value="Aisle">Aisle Seat</option>
                        <option value="Extra Legroom">Extra Legroom (+₹150)</option>
                        <option value="Front Row">Front Row (+₹200)</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              {/* Contact Information */}
              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                <span className="font-bold text-[11px] text-slate-700 block">
                  E-Ticket & PNR Delivery Contact
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">Mobile Phone (for SMS PNR)</label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Travel Protection Add-on */}
              <div 
                onClick={() => setIncludeInsurance(!includeInsurance)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  includeInsurance 
                    ? 'bg-emerald-50 border-emerald-300' 
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded flex items-center justify-center ${includeInsurance ? 'bg-emerald-600 text-white' : 'border border-slate-300'}`}>
                    {includeInsurance && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 text-xs">Comprehensive Travel Insurance (₹49/person)</span>
                    <p className="text-[10px] text-slate-500">Covers medical emergencies, lost baggage & trip delays up to ₹5,00,000</p>
                  </div>
                </div>
                <span className="font-bold text-emerald-700 font-mono text-xs">+₹{passengers.length * 49}</span>
              </div>

              {/* Total Bar & Button */}
              <div className="pt-2 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 block">Total for {passengers.length} traveler(s)</span>
                  <span className="text-base font-black text-slate-900 font-mono">₹{grandTotal.toLocaleString()}</span>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 text-xs cursor-pointer transition-colors"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: SECURE PAYMENT GATEWAY */}
          {step === 'payment' && (
            <div className="space-y-4 animate-fadeIn">
              {errorMessage && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Payment Methods Tabs */}
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`py-1.5 px-1 rounded-lg font-bold text-[10px] flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'upi' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Instant UPI</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-1.5 px-1 rounded-lg font-bold text-[10px] flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'card' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                  <span>Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('netbanking')}
                  className={`py-1.5 px-1 rounded-lg font-bold text-[10px] flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'netbanking' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 text-purple-600" />
                  <span>NetBanking</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('gpay')}
                  className={`py-1.5 px-1 rounded-lg font-bold text-[10px] flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'gpay' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Google Pay</span>
                </button>
              </div>

              {/* UPI Form */}
              {paymentMethod === 'upi' && (
                <div className="p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs">Scan & Pay via any UPI App</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Zero Surcharge
                    </span>
                  </div>

                  <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-emerald-100">
                    <div className="w-20 h-20 bg-slate-900 text-white rounded-xl flex items-center justify-center shrink-0 p-1">
                      <QrCode className="w-16 h-16 text-emerald-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-slate-900">Scan QR with GPay / PhonePe / Paytm</p>
                      <p className="text-[10px] text-slate-500">Amount: <strong>₹{grandTotal.toLocaleString()}</strong></p>
                      <p className="text-[9px] text-emerald-600">✓ Instant auto-confirmation within 2 seconds</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-600 block mb-1 font-semibold">Or enter Virtual Payment Address (VPA)</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600 font-mono"
                      placeholder="e.g. mobile@upi or username@okaxis"
                    />
                  </div>
                </div>
              )}

              {/* Credit / Debit Card Form */}
              {paymentMethod === 'card' && (
                <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs">Credit or Debit Card</span>
                    <span className="text-[10px] text-blue-700 font-medium">Visa • MasterCard • RuPay</span>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="text-[10px] text-slate-600 block mb-0.5">Card Number</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold tracking-wider focus:outline-blue-600"
                        placeholder="•••• •••• •••• ••••"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-600 block mb-0.5">Cardholder Name</label>
                        <input
                          type="text"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:outline-blue-600"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <label className="text-[10px] text-slate-600 block mb-0.5">Expiry</label>
                          <input
                            type="text"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold focus:outline-blue-600"
                            placeholder="MM/YY"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-600 block mb-0.5">CVV</label>
                          <input
                            type="password"
                            maxLength={4}
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold focus:outline-blue-600"
                            placeholder="•••"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* NetBanking Form */}
              {paymentMethod === 'netbanking' && (
                <div className="p-3.5 bg-purple-50/60 border border-purple-200 rounded-2xl space-y-3">
                  <span className="font-bold text-slate-800 text-xs block">Select Your Bank</span>
                  <div className="grid grid-cols-2 gap-2">
                    {['HDFC Bank', 'State Bank of India', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra'].map(bank => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className={`p-2 rounded-xl border text-left text-[11px] font-bold transition-all cursor-pointer ${
                          selectedBank === bank
                            ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Google Pay Form */}
              {paymentMethod === 'gpay' && (
                <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-white border border-amber-200 flex items-center justify-center mx-auto text-amber-600 font-black text-base">
                    G
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs">Fast Google Pay 1-Tap Authorization</h4>
                  <p className="text-[10px] text-slate-600 max-w-xs mx-auto">
                    Direct biometric authentication connected to {currentUserEmail}.
                  </p>
                </div>
              )}

              {/* Payment Bill Breakdown */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Base fare ({passengers.length} travelers):</span>
                  <span className="font-mono">₹{baseTotal.toLocaleString()}</span>
                </div>
                {includeInsurance && (
                  <div className="flex justify-between text-slate-600">
                    <span>Travel Insurance protection:</span>
                    <span className="font-mono text-emerald-600">₹{insuranceFee}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Taxes & Airport/Carrier fees (5%):</span>
                  <span className="font-mono">₹{taxConvenience}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200 text-xs">
                  <span>Total Payable:</span>
                  <span className="font-mono text-indigo-700 font-black">₹{grandTotal.toLocaleString()}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep('passengers')}
                  className="px-3 py-2 text-slate-600 hover:text-slate-900 font-semibold text-xs cursor-pointer"
                >
                  ← Edit Travelers
                </button>

                <button
                  type="button"
                  onClick={handleExecutePayment}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 text-xs cursor-pointer transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Authorize & Pay ₹{grandTotal.toLocaleString()}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: LOTTIE-STYLE PAYMENT PROCESSING ANIMATION */}
          {step === 'processing' && (
            <PaymentProcessingLottieAnimation
              amount={grandTotal}
              paymentMethod={paymentMethod}
              operatorName={ticketOffer.operator}
              vehicleOrCode={ticketOffer.vehicleOrCode}
              travelerCount={passengers.length}
            />
          )}

          {/* STEP 4: CONFIRMED E-TICKET */}
          {step === 'confirmed' && confirmedBooking && (
            <div className="space-y-4 animate-fadeIn">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-center space-y-1">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h4 className="font-black text-emerald-950 text-sm">Ticket Confirmed & Issued!</h4>
                <p className="text-[10px] text-emerald-800">
                  Confirmation SMS & E-ticket dispatched to <strong>{contactEmail}</strong>.
                </p>
              </div>

              {/* Realistic Boarding Pass / E-Ticket */}
              <div className="bg-white border-2 border-indigo-200 rounded-2xl shadow-sm overflow-hidden text-xs">
                {/* Boarding Pass Header */}
                <div className="bg-indigo-600 text-white p-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{ticketOffer.operatorLogo || '🎫'}</span>
                    <div>
                      <h5 className="font-bold text-xs">{ticketOffer.operator}</h5>
                      <span className="text-[9px] text-indigo-200">{ticketOffer.vehicleOrCode}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] uppercase tracking-wider text-indigo-200 block">Booking PNR</span>
                    <span className="font-mono font-black text-sm text-amber-300 tracking-wider">
                      {confirmedBooking.pnr}
                    </span>
                  </div>
                </div>

                {/* Route & Times */}
                <div className="p-3.5 space-y-3">
                  <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-3">
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Origin</span>
                      <span className="font-bold text-slate-900 text-xs">{ticketOffer.origin}</span>
                      <span className="text-[10px] font-mono text-indigo-600 block">{ticketOffer.departureTime}</span>
                    </div>

                    <div className="text-center px-2">
                      <span className="text-[9px] text-slate-400 font-semibold">{ticketOffer.duration}</span>
                      <div className="w-16 h-0.5 bg-indigo-200 my-0.5 relative mx-auto">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 absolute -top-0.5 right-0"></div>
                      </div>
                      <span className="text-[8px] text-emerald-600 font-bold">Non-Stop</span>
                    </div>

                    <div className="text-right">
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Destination</span>
                      <span className="font-bold text-slate-900 text-xs">{ticketOffer.destination}</span>
                      <span className="text-[10px] font-mono text-indigo-600 block">{ticketOffer.arrivalTime}</span>
                    </div>
                  </div>

                  {/* Travelers & Seat List */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Confirmed Passengers:</span>
                    {confirmedBooking.travelers.map((t, i) => (
                      <div key={i} className="flex items-center justify-between bg-slate-50 p-1.5 rounded-lg text-[10px]">
                        <span className="font-bold text-slate-800">{i + 1}. {t.name} ({t.age}y, {t.gender[0].toUpperCase()})</span>
                        <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                          Seat: {t.seatPreference || 'Assigned at Check-in'}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* QR & Barcode Section */}
                  <div className="pt-2 border-t border-dashed border-slate-200 flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-[9px] text-slate-400 block">Total Amount Paid</span>
                      <span className="font-mono font-black text-slate-900 text-sm">
                        ₹{confirmedBooking.totalAmount.toLocaleString()}
                      </span>
                      <span className="text-[9px] text-emerald-700 font-medium block">
                        ✓ {confirmedBooking.paymentDetailsSummary}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="w-14 h-14 bg-slate-900 text-white p-1 rounded-lg flex items-center justify-center">
                        <QrCode className="w-12 h-12 text-white" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Itinerary Integration Badge */}
              <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center gap-2 text-indigo-900 text-[11px]">
                <BookmarkCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Automatically locked into your Trip Plan as a confirmed booking with zero schedule conflict!</span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-1 gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Ticket</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <span>Done & View in Itinerary</span>
                  <Check className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
