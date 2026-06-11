import json
import math

import numpy as np
import pandas as pd
from matplotlib import pyplot as plt
from plotly.subplots import make_subplots
from scipy.stats import chi2, kurtosis
import plotly.graph_objects as go
from sklearn.feature_selection import SelectKBest
from sklearn.preprocessing import LabelEncoder, OrdinalEncoder
import seaborn as sns

import metrics_utils
import utils

def Max_Significance(data):
    max1, max2 = utils.find_two_largest(data)
    max_significance = max1 / sum(data) + 1 - max2 / max1
    return max_significance



def Anomaly_Significance(data):
    array = np.array(data)
    mean, std = np.mean(array), np.std(array)
    diff = np.max(np.abs(array - mean)) / std if std != 0 else 0
    return diff


def max_adjacent_ratio(lst):
    ratios = []
    maxV = max(lst)
    for i in range(len(lst)):
        current = lst[i]
        if current == maxV:
            left = lst[i - 1] if i > 0 else None
            right = lst[i + 1] if i < len(lst) - 1 else None

            # 计算左右比值
            left_ratio = right_ratio = 0
            if left != 0:
                left_ratio = current / left if left is not None else 0
            if right != 0:
                right_ratio = current / right if right is not None else 0

            # 取左右比值的最大值
            return max(left_ratio, right_ratio)

def adjacent_differences_sum(lst):
    differences = []
    for i in range(len(lst) - 1):  # 遍历到倒数第二个元素
        diff = abs(lst[i] - lst[i + 1])  # 计算当前元素与下一个元素的差值的绝对值
        differences.append(diff)
    return sum(differences)

def adjacent_differences_avg(lst):
    differences = []
    for i in range(len(lst) - 1):  # 遍历到倒数第二个元素
        diff = abs(lst[i] - lst[i + 1])  # 计算当前元素与下一个元素的差值的绝对值
        differences.append(diff)
    return sum(differences) / len(differences)

def featureAnalysis(version, metrics, metrics_type_map):
    for metric in metrics:
        # histogram_feature = pd.read_csv(f"raw_data/train/{version}_{metric}_generated_lists_features.csv").to_dict(
        #     orient='records')
        filename = f"raw_data/test/{version}_{metric}_generated_lists.json"
        with open(filename, 'r') as f:
            all_lists = json.load(f)
        histogram_feature = []
        for lst in all_lists:
            # lst = utils.runLaplace(lst, 0.5)
            min_val = min(lst)
            max_val = max(lst)
            max_val, second_max = utils.find_two_largest(lst)
            sum_val = sum(lst)
            size = len(lst)
            max_significance = Max_Significance(lst)
            anomaly_significance = Anomaly_Significance(lst)
            skewness = metrics_utils.calculate_standardized_skewness(lst)
            variance = np.var(lst)
            heavy_tailedness = kurtosis(lst)
            mean = np.mean(lst)
            mar = max_adjacent_ratio(lst)
            PriveletM = int(math.ceil(math.log(len(lst), 2)))

            delta = max_val - second_max
            ads = adjacent_differences_sum(lst)
            ada = adjacent_differences_avg(lst)
            gamma = max_val - min_val
            slist = sorted(lst)
            sorted_heavy_tailedness = kurtosis(slist)
            sada = adjacent_differences_avg(slist)
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            histogram_feature.append({
                'sorted_heavy_tailedness': sorted_heavy_tailedness,
            })
            # histogram_feature.append({
            #     # 'Min': min_val,
            #     # 'Max': max_val,
            #     # 'sMax': second_max,
            #     # 'Sum': sum_val,
            #     # 'Size': size,
            #     # 'skewness': skewness,
            #     # 'heavy_tailedness': heavy_tailedness,
            #     # 'Variance': variance,
            #     # 'Mean': mean,
            #     # "max_adjacent_ratio": mar,
            #     # 'delta': delta,
            #     # 'max_significance': max_significance,
            #     # 'anomaly_significance': anomaly_significance,
            #     # 'max_sum_rate': max_val / sum_val,
            #     # 'max1_max2_rate': max_val / second_max if second_max != 0 else 100,
            #     # 'adjacent_differences_sum': ads,
            #     # 'adjacent_differences_average': ada,
            #     # 'PriveletM': PriveletM,
            #     # "gamma": gamma,
            #     'sorted_heavy_tailedness': sorted_heavy_tailedness,
            #     # 'sorted_adjacent_differences_average': sada
            # })
        histogram_feature = pd.DataFrame(histogram_feature)
        # histogram_feature.to_csv(f'raw_data/train/{version}_{metric}_generated_lists_features.csv', index=False)

        # cur_algorithm = 'Privelet'
        # with open(f'DELPHI_data/{version}_{metric}_DELPHI_data.json', 'r', encoding='utf-8') as jsonFile:
        #     error_data = json.load(jsonFile)
        #
        #     min_key_list = []
        #     for idx in range(len(histogram_feature)):
        #         # for epsilon in np.arange(0.01, 1.01, 0.01):
        #         epsilon = 0.5
        #         epsilon_str = f'{epsilon:.2f}'
        #         cur_error_data = error_data[epsilon_str]
        #         min_key = min(cur_error_data, key=lambda k: cur_error_data[k][idx])
        #         min_value = cur_error_data[min_key][idx]
        #         algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
        #         best_algorithm_list = []
        #         for algorithm in algorithm_list:
        #             if cur_error_data[algorithm][idx] < 1.2 * min_value:
        #                 best_algorithm_list.append(algorithm)
        #         state = 1
        #         if 'Laplace' not in best_algorithm_list and 'AHP' not in best_algorithm_list:
        #             state = 1
        #         elif 'Laplace' in best_algorithm_list and 'AHP' not in best_algorithm_list:
        #             state = 2
        #         elif 'Laplace' not in best_algorithm_list and 'AHP' in best_algorithm_list:
        #             state = 3
        #         elif 'Laplace' in best_algorithm_list and 'AHP' in best_algorithm_list:
        #             state = 4
        #         min_key_list.append(state)

        X_df = histogram_feature
        with open('AnalysisData&graph/Min_element_significance_S_0.50_LossList.json', 'r') as f:
            LossList = json.load(f)
            Loss = [value for d in LossList for value in d.values()]
            X_df['Loss'] = Loss
        y_list = [key for d in LossList for key in d.keys()]

        # 转换为DataFrame
        df = pd.DataFrame(X_df)
        df['class'] = y_list  # 添加类别列
        df = df[df['Loss'] < 50]
        # df = df[df['class'].isin(['Laplace', 'EFPA', 'Privelet'])]

        # 设置可视化参数
        plt.figure(figsize=(12, 12))
        sns.set_style("whitegrid")
        palette = sns.color_palette("husl", n_colors=len(df['class'].unique()))

        # 绘制散点矩阵图
        scatter_matrix = sns.pairplot(
            df,
            hue="class",
            palette=palette,
            diag_kind="kde",  # 对角线显示核密度估计
            plot_kws={
                's': 20,  # 点大小
                'edgecolor': 'w',  # 点边缘颜色
                'linewidth': 1,  # 边缘线宽
                'alpha': 0.8  # 透明度
            },
            diag_kws={
                'fill': True,  # 填充密度曲线
                'alpha': 0.3  # 填充透明度
            },
            corner=False  # 显示完整矩阵
        )

        # 设置特定轴的范围
        for ax in scatter_matrix.axes.flat:
            if ax.get_xlabel() == 'sorted_heavy_tailedness':
                ax.set_xlim(-2.1, 2.2)  # 设置x轴为sepal_length的范围

        # 添加标题
        scatter_matrix.fig.suptitle("属性分布散点矩阵", y=1.02, fontsize=14)

        # 调整布局
        plt.tight_layout()
        plt.show()

        # 输出统计信息
        print("各类别统计描述：")
        print(df.groupby('class').describe().T)

            # df['index'] = df.index  # 添加索引列用于 hover 显示
            #
            # # 获取特征列表
            # features = df.columns[:-2]  # 排除 'class' 和 'index'
            #
            # # 创建散点矩阵图
            # fig = make_subplots(
            #     rows=len(features),
            #     cols=len(features),
            #     shared_xaxes=False,
            #     shared_yaxes=False,
            #     horizontal_spacing=0.05,
            #     vertical_spacing=0.05
            # )
            #
            # # 填充矩阵
            # for i, row_feature in enumerate(features):
            #     for j, col_feature in enumerate(features):
            #         if i == j:
            #             # 对角线显示直方图
            #             fig.add_trace(
            #                 go.Histogram(
            #                     x=df[row_feature],
            #                     name=row_feature,
            #                     marker_color='lightblue'
            #                 ),
            #                 row=i + 1, col=j + 1
            #             )
            #         else:
            #             # 非对角线显示散点图
            #             scatter = go.Scatter(
            #                 x=df[col_feature],
            #                 y=df[row_feature],
            #                 mode='markers',
            #                 marker=dict(
            #                     color=df['class'].astype('category').cat.codes,
            #                     colorscale='Viridis',
            #                     size=8,
            #                     line=dict(width=1, color='white')
            #                 ),
            #                 text=df['index'],  # hover 显示索引
            #                 hoverinfo='text+x+y',
            #                 name=f"{col_feature} vs {row_feature}"
            #             )
            #             fig.add_trace(scatter, row=i + 1, col=j + 1)
            #
            # # 更新布局
            # fig.update_layout(
            #     title="交互式散点矩阵图（Hover 显示索引）",
            #     showlegend=False,
            #     height=800,
            #     width=800
            # )
            #
            # # 更新坐标轴标签
            # for i, feature in enumerate(features):
            #     fig.update_xaxes(title_text=feature, row=len(features), col=i + 1)
            #     fig.update_yaxes(title_text=feature, row=i + 1, col=1)
            #
            # # 显示图表
            # fig.show()