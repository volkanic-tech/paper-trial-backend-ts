import express from 'express';

const router = express.Router();
router.use('/auth/admin', require('../modules/auth/admin/admin.route').default);
router.use('/product', require('../modules/product/product.route').default);
router.use('/invoice', require('../modules/invoice/invoice.route').default);
router.use('/order', require('../modules/order/order.route').default);
router.use('/payment', require('../modules/payment/payment.route').default);
router.use('/vendor', require('../modules/vendor/vendor.route').default);
router.use('/category', require('../modules/category/category.route').default);
router.use('/bundle', require('../modules/bundle/bundle.route').default);
router.use('/auth/customer', require('../modules/auth/customer/customer.route').default);
export default router;
