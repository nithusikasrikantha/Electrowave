import React from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Download } from "lucide-react";

const OrderReport = ({ orders }) => {
  // Helper function to determine if order should count in earnings (matches backend logic)
  const shouldCountInEarnings = (order) => {
    // Card/PayPal/Apple payments: Count immediately when order is placed (even if status is Pending)
    if (['card', 'paypal', 'apple'].includes(order.paymentMethod)) {
      return order.paymentStatus === 'Completed';
    }
    
    // COD payments: Only count when delivered (payment status changes to Completed on delivery)
    if (order.paymentMethod === 'cod') {
      return order.orderStatus === 'Delivered' && order.paymentStatus === 'Completed';
    }
    
    return false;
  };

  // Helper function to determine if order should be counted as paid
  const isOrderPaid = (order) => {
    // Card/PayPal/Apple payments: Always considered paid (payment processed immediately)
    if (['card', 'paypal', 'apple'].includes(order.paymentMethod)) {
      return order.paymentStatus === 'Completed'; // Card payments are paid immediately
    }
    
    // COD orders: Only paid when delivered
    if (order.paymentMethod === 'cod') {
      return order.orderStatus === 'Delivered' && order.paymentStatus === 'Completed';
    }
    
    return false;
  };

  // Helper function to determine if order should be counted as unpaid
  const isOrderUnpaid = (order) => {
    // Only COD orders that haven't been delivered are considered unpaid
    if (order.paymentMethod === 'cod') {
      return order.orderStatus !== 'Delivered';
    }
    
    // Card payments are never unpaid (they're processed immediately)
    return false;
  };

  // Get payment method display name
  const getPaymentMethodName = (paymentMethod) => {
    const paymentMethods = {
      'card': 'Card',
      'paypal': 'PayPal',
      'apple': 'Apple Pay',
      'cod': 'Cash on Delivery'
    };
    return paymentMethods[paymentMethod] || paymentMethod;
  };

  const generateReport = () => {
    if (!orders || orders.length === 0) {
      alert("No orders available to generate a report.");
      return;
    }

    const doc = new jsPDF();

    // Filter orders based on corrected logic
    const paidOrders = orders.filter(isOrderPaid);
    const unpaidOrders = orders.filter(isOrderUnpaid);

    // Calculate totals
    const totalRevenue = paidOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
    const pendingRevenue = unpaidOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);

    // Payment method breakdown for paid orders
    const cardOrders = paidOrders.filter(order => ['card', 'paypal', 'apple'].includes(order.paymentMethod));
    const codDeliveredOrders = paidOrders.filter(order => order.paymentMethod === 'cod' && order.orderStatus === 'Delivered');
    
    // Payment method breakdown for unpaid orders (only COD orders that haven't been delivered)
    const codPendingOrders = unpaidOrders.filter(order => order.paymentMethod === 'cod' && order.orderStatus !== 'Delivered');

    // Header
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text("Order Report - Earnings Analysis", 14, 22);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Generated on: ${new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })}`, 14, 30);
    doc.text("Report Logic: Card payments always count as paid | COD pending orders count as unpaid | COD delivered orders count as paid", 14, 36);

    // Summary Section
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text("Summary", 14, 50);
    
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.text(`Total Orders: ${orders.length}`, 14, 60);
    doc.text(`Paid Orders (Counted in Earnings): ${paidOrders.length}`, 14, 68);
    doc.text(`Unpaid Orders (Not Counted in Earnings): ${unpaidOrders.length}`, 14, 76);
    doc.text(`Total Revenue (Actual Earnings): $${totalRevenue.toFixed(2)}`, 14, 84);
    doc.text(`Pending Revenue (COD Not Yet Delivered): ${pendingRevenue.toFixed(2)}`, 14, 92);

    // Payment Method Breakdown
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text("Payment Method Breakdown", 14, 106);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Card/PayPal/Apple Pay (Always Paid): ${cardOrders.length} orders - ${cardOrders.reduce((sum, order) => sum + order.totalAmount, 0).toFixed(2)}`, 14, 114);
    doc.text(`COD Delivered (Now Paid): ${codDeliveredOrders.length} orders - ${codDeliveredOrders.reduce((sum, order) => sum + order.totalAmount, 0).toFixed(2)}`, 14, 122);
    doc.text(`COD Pending (Still Unpaid): ${codPendingOrders.length} orders - ${codPendingOrders.reduce((sum, order) => sum + order.totalAmount, 0).toFixed(2)}`, 14, 130);

    // Paid Orders Table (Card payments + Delivered COD orders)
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text("Paid Orders (Card Payments + Delivered COD)", 14, 148);
    
    autoTable(doc, {
      startY: 155,
      head: [["Order ID", "Customer Name", "Total Amount", "Payment Method", "Order Status", "Payment Status"]],
      body: paidOrders.map((order) => [
        order._id.substring(order._id.length - 8), // Show last 8 chars of ID
        `${order.user?.firstName || "Unknown"} ${order.user?.lastName || "User"}`,
        `$${order.totalAmount.toFixed(2)}`,
        getPaymentMethodName(order.paymentMethod),
        order.orderStatus || 'Pending',
        order.paymentStatus || 'Pending'
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [34, 197, 94], textColor: 255 },
      alternateRowStyles: { fillColor: [240, 253, 244] }
    });

    // Add new page if needed
    const finalY = doc.lastAutoTable.finalY;
    if (finalY > 250) {
      doc.addPage();
    }

    // Unpaid Orders Table (Only COD orders not yet delivered)
    const startY = finalY > 250 ? 20 : finalY + 15;
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text("Unpaid Orders (COD Orders Not Yet Delivered)", 14, startY);
    
    if (unpaidOrders.length > 0) {
      autoTable(doc, {
        startY: startY + 7,
        head: [["Order ID", "Customer Name", "Total Amount", "Payment Method", "Order Status", "Payment Status"]],
        body: unpaidOrders.map((order) => [
          order._id.substring(order._id.length - 8), // Show last 8 chars of ID
          `${order.user?.firstName || "Unknown"} ${order.user?.lastName || "User"}`,
          `$${order.totalAmount.toFixed(2)}`,
          getPaymentMethodName(order.paymentMethod),
          order.orderStatus || 'Pending',
          order.paymentStatus || 'Pending'
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [239, 68, 68], textColor: 255 },
        alternateRowStyles: { fillColor: [254, 242, 242] }
      });
    } else {
      doc.setFontSize(10);
      doc.setFont(undefined, 'italic');
      doc.text("No unpaid COD orders found - all COD orders have been delivered or no COD orders exist.", 14, startY + 10);
    }

    // Footer with additional info
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont(undefined, 'normal');
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 30, doc.internal.pageSize.height - 10);
      doc.text("* Card/PayPal/Apple Pay orders are always counted as paid (processed immediately)", 14, doc.internal.pageSize.height - 15);
      doc.text("* COD orders are paid only when delivered, unpaid while pending/shipped", 14, doc.internal.pageSize.height - 10);
    }

    // Generate filename with current date
    const filename = `orders-earnings-report-${new Date().toISOString().split("T")[0]}.pdf`;
    doc.save(filename);

    // Show success message
    alert(`Report generated successfully!\n\nSummary:\n- Total Orders: ${orders.length}\n- Paid Orders: ${paidOrders.length}\n- Unpaid Orders: ${unpaidOrders.length}\n- Actual Revenue: $${totalRevenue.toFixed(2)}\n- Pending Revenue: $${pendingRevenue.toFixed(2)}`);
  };

  return (
    <button
      onClick={generateReport}
      className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 shadow-sm"
      title="Generate detailed earnings report with proper payment method logic"
    >
      <Download className="h-5 w-5" />
      Generate Report
    </button>
  );
};

export default OrderReport;