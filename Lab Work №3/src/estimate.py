def calculate_price(base_kopecks, percent):
    """Рассчитать цену в копейках и округлить половину копейки вверх."""
    return (base_kopecks * percent + 50) // 100
