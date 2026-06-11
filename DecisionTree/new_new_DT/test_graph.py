from collections import defaultdict

from matplotlib import pyplot as plt
from matplotlib.ticker import PercentFormatter

metricsMap = {
    'Max_element_C': {'DAWA': 0.21, 'Privelet': 0.415, 'MWEM': 0.0, 'HB': 0.225, 'DPcube': 0.2, 'Laplace': 0.52, 'AHP': 0.435, 'PHP': 0.055, 'EFPA': 0.24, 'recommend': 0.555, 'noisy_recommend': 0.565},
    'Max_element_significance_S': {'DAWA': 0.08, 'Privelet': 0.435, 'MWEM': 0.02, 'HB': 0.02, 'DPcube': 0.07, 'Laplace': 0.53, 'AHP': 0.38, 'PHP': 0.105, 'EFPA': 0.055, 'recommend': 0.575, 'noisy_recommend': 0.525},
    'Min_element_C': {'DAWA': 0.09, 'Privelet': 0.345, 'MWEM': 0.0, 'HB': 0.11, 'DPcube': 0.1, 'Laplace': 0.61, 'AHP': 0.25, 'PHP': 0.035, 'EFPA': 0.14, 'recommend': 0.665, 'noisy_recommend': 0.49},
    'Min_element_significance_S': {'DAWA': 0.41, 'Privelet': 0.55, 'MWEM': 0.545, 'HB': 0.315, 'DPcube': 0.535, 'Laplace': 0.535, 'AHP': 0.58, 'PHP': 0.65, 'EFPA': 0.325, 'recommend': 0.715, 'noisy_recommend': 0.54},
    'Outliers_element_C': {'DAWA': 0.21, 'Privelet': 0.605, 'MWEM': 0.015, 'HB': 0.225, 'DPcube': 0.265, 'Laplace': 0.67, 'AHP': 0.3, 'PHP': 0.02, 'EFPA': 0.285, 'recommend': 0.675, 'noisy_recommend': 0.475},
    'Outliers_element_significance_S': {'DAWA': 0.025, 'Privelet': 0.47, 'MWEM': 0.015, 'HB': 0.025, 'DPcube': 0.02, 'Laplace': 0.54, 'AHP': 0.27, 'PHP': 0.02, 'EFPA': 0.095, 'recommend': 0.715, 'noisy_recommend': 0.375},
    'Skewness_value_C': {'DAWA': 0.43, 'Privelet': 0.415, 'MWEM': 0.6, 'HB': 0.45, 'DPcube': 0.895, 'Laplace': 0.435, 'AHP': 0.405, 'PHP': 0.53, 'EFPA': 0.445, 'recommend': 0.83, 'noisy_recommend': 0.775},
    'Skewness_value_S': {'DAWA': 0.0, 'Privelet': 0.565, 'MWEM': 0.0, 'HB': 0.0, 'DPcube': 0.115, 'Laplace': 0.655, 'AHP': 0.13, 'PHP': 0.0, 'EFPA': 0.035, 'recommend': 0.73, 'noisy_recommend': 0.435},
    'Discreteness_value_C': {'DAWA': 0.0, 'Privelet': 0.01, 'MWEM': 0.86, 'HB': 0.0, 'DPcube': 0.98, 'Laplace': 0.0, 'AHP': 0.0, 'PHP': 0.0, 'EFPA': 0.0, 'recommend': 0.57, 'noisy_recommend': 0.575},
    'Discreteness_value_S': {'DAWA': 0.0, 'Privelet': 0.685, 'MWEM': 0.0, 'HB': 0.0, 'DPcube': 0.0, 'Laplace': 0.905, 'AHP': 0.035, 'PHP': 0.0, 'EFPA': 0.0, 'recommend': 0.905, 'noisy_recommend': 0.905},
    'Heavy_Tailedness_value_C': {'DAWA': 0.535, 'Privelet': 0.525, 'MWEM': 0.57, 'HB': 0.515, 'DPcube': 1.0, 'Laplace': 0.505, 'AHP': 0.52, 'PHP': 0.595, 'EFPA': 0.52, 'recommend': 0.8, 'noisy_recommend': 0.55},
    'Heavy_Tailedness_value_S': {'DAWA': 0.0, 'Privelet': 0.57, 'MWEM': 0.0, 'HB': 0.0, 'DPcube': 0.005, 'Laplace': 0.715, 'AHP': 0.175, 'PHP': 0.0, 'EFPA': 0.05, 'recommend': 0.86, 'noisy_recommend': 0.315},
    'Rank_element_C': {'DAWA': 0.61, 'Privelet': 0.945, 'MWEM': 0.595, 'HB': 0.605, 'DPcube': 0.595, 'Laplace': 0.945, 'AHP': 0.625, 'PHP': 0.595, 'EFPA': 0.7, 'recommend': 0.925, 'noisy_recommend': 0.805},
    'Rank_element_S': {'DAWA': 0.09, 'Privelet': 0.76, 'MWEM': 0.0, 'HB': 0.105, 'DPcube': 0.06, 'Laplace': 0.805, 'AHP': 0.325, 'PHP': 0.065, 'EFPA': 0.125, 'recommend': 0.92, 'noisy_recommend': 0.555},
    'Max_value_C': {'DAWA': 0.63, 'Privelet': 0.645, 'MWEM': 0.67, 'HB': 0.665, 'DPcube': 0.89, 'Laplace': 0.62, 'AHP': 0.625, 'PHP': 0.645, 'EFPA': 0.64, 'recommend': 0.9, 'noisy_recommend': 0.845},
    'Max_value_S': {'DAWA': 0.0, 'Privelet': 0.68, 'MWEM': 0.0, 'HB': 0.0, 'DPcube': 0.0, 'Laplace': 0.715, 'AHP': 0.175, 'PHP': 0.0, 'EFPA': 0.0, 'recommend': 0.86, 'noisy_recommend': 0.545},
    'Min_value_C': {'DAWA': 0.2, 'Privelet': 0.21, 'MWEM': 0.94, 'HB': 0.2, 'DPcube': 0.98, 'Laplace': 0.2, 'AHP': 0.2, 'PHP': 0.2, 'EFPA': 0.2, 'recommend': 0.98, 'noisy_recommend': 0.92},
    'Min_value_S': {'DAWA': 0.0, 'Privelet': 0.655, 'MWEM': 0.0, 'HB': 0.0, 'DPcube': 0.0, 'Laplace': 0.7, 'AHP': 0.195, 'PHP': 0.0, 'EFPA': 0.0, 'recommend': 0.87, 'noisy_recommend': 0.495},
    'Outliers_value_C': {'DAWA': 0.795, 'Privelet': 0.815, 'MWEM': 0.87, 'HB': 0.76, 'DPcube': 0.68, 'Laplace': 0.815, 'AHP': 0.805, 'PHP': 0.86, 'EFPA': 0.75, 'recommend': 0.87, 'noisy_recommend': 0.8},
    'Outliers_value_S': {'DAWA': 0.2, 'Privelet': 0.65, 'MWEM': 0.03, 'HB': 0.225, 'DPcube': 0.45, 'Laplace': 0.675, 'AHP': 0.3, 'PHP': 0.005, 'EFPA': 0.29, 'recommend': 0.67, 'noisy_recommend': 0.4},
    # 'Clusters_element_C', 'Clusters_element_significance_S',
    'MSE_value_C': {'DAWA': 0.36, 'Privelet': 0.35, 'MWEM': 0.855, 'HB': 0.33, 'DPcube': 0.93, 'Laplace': 0.275, 'AHP': 0.29, 'PHP': 0.655, 'EFPA': 0.335, 'recommend': 0.86, 'noisy_recommend': 0.835},
    'MSE_value_S': {'DAWA': 0.0, 'Privelet': 0.5, 'MWEM': 0.0, 'HB': 0.0, 'DPcube': 0.0, 'Laplace': 0.855, 'AHP': 0.15, 'PHP': 0.0, 'EFPA': 0.0, 'recommend': 0.945, 'noisy_recommend': 0.61},
    'MAE_value_C': {'DAWA': 0.255, 'Privelet': 0.29, 'MWEM': 0.82, 'HB': 0.255, 'DPcube': 0.88, 'Laplace': 0.21, 'AHP': 0.21, 'PHP': 0.505, 'EFPA': 0.25, 'recommend': 0.875, 'noisy_recommend': 0.885},
    'MAE_value_S': {'DAWA': 0.015, 'Privelet': 0.64, 'MWEM': 0.0, 'HB': 0.0, 'DPcube': 0.0, 'Laplace': 0.8, 'AHP': 0.265, 'PHP': 0.0, 'EFPA': 0.0, 'recommend': 0.935, 'noisy_recommend': 0.555}
}

curData = {}
colors = ['#46a6df', '#286db6', '#0c903b', '#90c32a', '#fbe313', '#f1b838', '#e15b22', '#c64892', '#5f1b85', '#717070', '#7c5024']
for key in metricsMap:
    curData = metricsMap[key]

    # 提取键和值
    categories = ['recommend', 'noisy_recommend', 'DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
    values = [curData[key] for key in categories]
    fig, ax = plt.subplots(figsize=(8, 6))
    # 创建直方图
    plt.bar(categories, values, color=colors)

    ax.yaxis.set_major_formatter(PercentFormatter(1.0))  # 1.0表示1.0=100%
    ax.set_ylim(0, 1)

    # 添加标题和标签
    plt.title('直方图示例')
    plt.xlabel('类别')
    plt.ylabel('Accuracy')
    plt.savefig(f'result/{key}.svg', format='svg', dpi=300)
    # 显示图形
    plt.show()


