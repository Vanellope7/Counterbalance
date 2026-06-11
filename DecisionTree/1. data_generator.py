import math
import random
import json
from collections import Counter, defaultdict

import numpy as np
import pandas as pd
from requests import delete
from scipy.optimize import minimize

import metrics_utils
import utils
from scipy.stats import kurtosis, stats
from metrics_utils import calculate_standardized_skewness
from test import Laplace

algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']

def get_avg_dp_output(data, metric, algorithm, epsilon, time, metrics_type):
    func = getattr(utils, 'run' + algorithm)
    metric_func = getattr(metrics_utils, metric)
    error = 0
    for i in range(time):
        noise_data = func(data, epsilon)
        if metrics_type == 'O':
            error += metric_func(data, noise_data) / time
        elif metrics_type == 'S':
            error += metric_func(data, noise_data) / time
        elif metrics_type == 'T':
            error += metric_func(data, noise_data, 0.5) / time
        elif metrics_type == 'V':
            error += metric_func(data, noise_data) / time


    return error

def get_keys_with_min_value(d):
    # 找到字典中的最小值
    if len(d.values()) == 0:
        print('xxx')
    min_value = min(d.values())

    # 找到所有值等于最小值的键
    keys_with_min_value = [key for key, value in d.items() if value == min_value]

    return keys_with_min_value

def isSimilarityKey(cur, target):
    for i in range(len(cur)):
        if int(cur[i]) - target[i] > 1 or int(cur[i]) - target[i] < 0:
            return False
    return True

def generate_data_with_kurtosis(target_kurtosis_range=(-1.1, -0.9), size=4, data_range=(0, 100), num_samples=1):
    """
    生成峰度在指定范围内的数据列表

    参数:
    - target_kurtosis_range: 目标峰度范围(默认0.9-1.1)
    - size: 每个列表的数据量(默认100)
    - data_range: 数据范围(默认0-100)
    - num_samples: 要生成的列表数量(默认1)

    返回:
    - 包含num_samples个列表的列表，每个列表满足峰度要求
    """
    results = []

    for _ in range(num_samples):
        # 初始随机数据
        data = np.random.randint(data_range[0], data_range[1] + 1, size)

        # 调整数据以满足峰度要求
        def objective(x):
            current_kurtosis = stats.kurtosis(x, fisher=False)  # 使用Pearson定义(正态分布=3)
            target = np.mean(target_kurtosis_range) + 3  # 转换为Pearson定义
            return (current_kurtosis - target) ** 2

        # 优化调整数据
        bounds = [(data_range[0], data_range[1]) for _ in range(size)]
        res = minimize(objective, data, bounds=bounds, method='L-BFGS-B')

        # 四舍五入为整数
        adjusted_data = np.round(res.x).astype(int)
        adjusted_data = np.clip(adjusted_data, data_range[0], data_range[1])

        # 检查最终峰度
        final_kurtosis = stats.kurtosis(adjusted_data, fisher=False) - 3  # 转换为超额峰度
        if target_kurtosis_range[0] <= final_kurtosis <= target_kurtosis_range[1]:
            results.append(adjusted_data.tolist())
        else:
            # 如果未满足要求，可以重试或接受近似值
            results.append(adjusted_data.tolist())

    return results if num_samples > 1 else results[0]


def cosine_similarity_np(vec1, vec2):
    """使用NumPy计算余弦相似度"""
    vec1 = np.array(vec1)
    vec2 = np.array(vec2)

    dot_product = np.dot(vec1, vec2)
    norm1 = np.linalg.norm(vec1)
    norm2 = np.linalg.norm(vec2)

    if norm1 == 0 or norm2 == 0:
        return 0.0

    return dot_product / (norm1 * norm2)

def generate_lists(version, metric, metrics_type, mode, raw_count_map, epsilon):
    lengths = range(6, 20)
    # ranges = range(0, 1001, 100)
    # result_lists = []
    # num = 1500
    # if mode == 'test':
    #     num = 500
    # for _ in range(num):
    #     # 随机生成每个列表的长度，范围是2到20
    #     for length in lengths:
    #         # 随机生成列表的元素，元素范围是0到1000
    #         random_list = [random.randint(0, 100) for _ in range(length)]
    #         result_lists.append(random_list)
    #
    # print(f'random_list generated {len(result_lists)}')

    if mode == 'train' or mode == 'test':
        # selected_indices1 = []
        # selected_indices0 = []
        # selected_indices_1 = []
        # for i in range(len(result_lists)):
        #     lst = result_lists[i]
        #     sht = stats.kurtosis(sorted(lst))
        #     if math.isnan(sht):
        #         continue
        #     if sht < 1.1 and sht > 0.9:
        #         selected_indices1.append(i)
        #     if sht < 0.1 and sht > -0.1:
        #         selected_indices0.append(i)
        #     if sht < -0.9 and sht > -1.1:
        #         selected_indices_1.append(i)
        if mode == 'train':
            num_samples = 8
        else:
            num_samples = 8

        train_lists_2 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(-2.1, -1.9), size=k, num_samples=num_samples)][:100]
        train_lists_1 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(-1.1, -0.9), size=k, num_samples=num_samples)][:100]
        train_lists0 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(-0.1, 0.1), size=k, num_samples=num_samples)][:100]
        train_lists1 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(0.9, 1.1), size=k, num_samples=num_samples)][:100]
        train_lists2 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(1.9, 2.1), size=k, num_samples=num_samples)][:100]
        train_dataset = [train_lists_2, train_lists_1, train_lists0, train_lists1, train_lists2]

        test_lists_2 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(-2.1, -1.9), size=k, num_samples=num_samples)][:100]
        test_lists_1 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(-1.1, -0.9), size=k, num_samples=num_samples)][:100]
        test_lists0 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(-0.1, 0.1), size=k, num_samples=num_samples)][:100]
        test_lists1 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(0.9, 1.1), size=k, num_samples=num_samples)][:100]
        test_lists2 = [item for k in range(7, 21) for item in generate_data_with_kurtosis(target_kurtosis_range=(1.9, 2.1), size=k, num_samples=num_samples)][:100]
        test_dataset = [test_lists_2, test_lists_1, test_lists0, test_lists1, test_lists2]
        ret = {}
        if mode == 'train':
            # 计算每个列表的统计量
            names = ['(-2)', '(-1)', '(0)', '(1)', '(2)'] #
            for i, name in enumerate(names):
                # filename = f"new_new_DT/{version}_{metric}_{name}_{round(epsilon, 2)}_newDT.json"
                # # vectors.append(cosine_similarity_np(vectors[0], vectors[1]))
                # with open(filename, 'r') as f:
                #     test_vector = json.load(f)[0]
                #     if len(list(filter(lambda x: x > 0.3, test_vector))) != 0:
                #         continue
                vectors = []
                for cur in [train_dataset, ]: #test_dataset
                    dataset = cur[i]
                    min_key_agg_list = []
                    for data in dataset:
                        temp = {}
                        # print(data)
                        for algorithm in algorithm_list:
                            loss = get_avg_dp_output(data, metric, algorithm, round(epsilon, 2), 20,
                                                     metrics_type)
                            temp[algorithm] = loss
                        # print(data)
                        min_key = min(temp, key=temp.get)
                        min_key_list = [key for key in algorithm_list if temp[key] <= temp[min_key] * 1.1]
                        min_key_agg_list.extend(min_key_list)
                    min_key_counter = dict(Counter(min_key_agg_list))
                    for key in min_key_counter.keys():
                        min_key_counter[key] = min_key_counter[key] / len(dataset)
                    vector = []
                    for algorithm in algorithm_list:
                        vector.append(min_key_counter.get(algorithm, 0))
                    vectors.append(vector)
                filename = f"new_new_DT/{version}_{metric}_{name}_{round(epsilon, 2)}_newDT.json"
                # vectors.append(cosine_similarity_np(vectors[0], vectors[1]))
                with open(filename, 'w') as f:
                    json.dump(vectors, f)
    return None


def find_two_largest(nums):
  if len(nums) < 2:
    return None, None  # 如果列表长度不足2，返回 None

  first, second = float('-inf'), float('-inf')
  for num in nums:
    if num > first:
      second = first
      first = num
    elif num > second:
      second = num
  return first, second


def Max_Significance(data):
    max1, max2 = find_two_largest(data)
    if max1 == 0:
        return 0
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

def find_two_minimum(nums):
  if len(nums) < 2:
    return None, None  # 如果列表长度不足2，返回 None

  first, second = float('inf'), float('inf')
  firstIdx, secondIdx = 0, 0
  for idx, num in enumerate(nums):
    if num < first:
      second = first
      secondIdx = firstIdx
      first = num
      firstIdx = idx
    elif num < second:
      second = num
      secondIdx = idx
  return first, second, firstIdx, secondIdx


def generate_dataframe(lists, nom, epsilon):
    # 生成包含每个列表特征的数据框
    data = []
    for lst in lists:
        if nom == 'noisy':
            lst = utils.runEFPA(lst, epsilon)
            lst = [0 if d < 0 else d for d in lst]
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
        min1, min2, minIdx1, minIdx2 = find_two_minimum(lst)
        if min1 == 0:
            min_S = -1
        else:
            min_S = max(lst) / min1 + min2 / min1

        data.append({
            'Max': max_val,
            'max_significance': max_significance,
            'sMax': second_max,
            'Sum': sum_val,

            'Min': min_val,
            # 'sMin': min2,



            # 'Size': size,
            # 'skewness': skewness,
            # 'heavy_tailedness': heavy_tailedness,
            # 'min_S': min_S,
            'Mean': mean,
            'Variance': variance,

            # "max_adjacent_ratio": mar,
            # 'delta': delta,

            # 'anomaly_significance': anomaly_significance,
            # 'max_sum_rate': max_val / sum_val,
            # 'max1_max2_rate': max_val / second_max if second_max != 0 else 100,
            # 'adjacent_differences_sum': ads,
            # 'adjacent_differences_average': ada,
            # 'PriveletM': PriveletM,
            # "gamma": gamma,
            # 'sorted_heavy_tailedness': sorted_heavy_tailedness,
            # 'sorted_adjacent_differences_average': sada
        })
    df = pd.DataFrame(data)
    return df

# 生成所有可能的列表组合



def generate_raw_data(version, metrics, metrics_type_map, epsilon):
    mode_list = ['train'] #,'test'
    # for i in range(2):
    count_map = None
    for mode in mode_list:
        for metric in metrics:
            # all_lists = [[[81, 41, 38, 51, 26, 65, 47, 78, 69, 33, 87, 6, 2], [72, 29, 73, 2, 45, 41, 15, 87, 34, 58, 18, 50, 82, 68, 65]]]
            all_lists = generate_lists(version, metric, metrics_type_map[metric], mode, count_map, epsilon*0.9)
            # for i, name in enumerate([ '(0)', '(1)']): #'(-1)',
            #     filename = f"raw_data/{mode}/{version}_{metric}_{name}_{round(epsilon*0.9, 2)}_generated_lists.json"
                # with open(filename, 'w') as f:
                #     json.dump(all_lists[i], f)
            #     # with open(f"raw_data/{mode}/{version}_{metric}_generated_lists.json", 'r') as f:
            #     #     all_lists = json.load(f)
            #
            #     # print(f"File {filename} saved with {len(all_lists)} lists.")
            #
            #     # 生成包含每个列表特征的数据框，并保存到 CSV 文件中
            #     for nom in ['noisy', 'nnoisy']:
            #         df = generate_dataframe(all_lists[i], nom, epsilon*0.1)
            #         df.to_csv(f'raw_data/{mode}/{version}_{metric}_{name}_{nom}_{round(epsilon*0.1, 2)}_generated_lists_features.csv', index=False)
            # print(f"每个列表的特征已保存到 generated_lists_{i+1}_features.csv 文件中。")



# # 生成并保存十份文件
# generate_and_save_files()